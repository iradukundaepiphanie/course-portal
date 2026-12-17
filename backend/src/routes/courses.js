import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { prisma } from '../db.js';
import { auth, requireRole, wrap } from '../middleware.js';

const router = Router();
router.use(auth);

export const uploadDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname)),
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const removeFile = (filename) => fs.promises.unlink(path.join(uploadDir, filename)).catch(() => {});

const shape = (c, userId) => ({
  id: c.id, code: c.code, title: c.title, description: c.description, createdAt: c.createdAt,
  lecturer: c.lecturer, lecturerId: c.lecturerId,
  students: c._count?.enrollments ?? 0, materials: c._count?.materials ?? 0,
  enrolled: userId ? (c.enrollments || []).some((e) => e.userId === userId) : false,
});
const include = (userId) => ({
  lecturer: { select: { id: true, name: true } },
  _count: { select: { enrollments: true, materials: true } },
  enrollments: { where: { userId }, select: { userId: true } },
});

router.get('/', wrap(async (req, res) => {
  const q = (req.query.q || '').toString().trim();
  const scope = req.query.scope;
  const where = {
    ...(q && { OR: [{ title: { contains: q } }, { code: { contains: q } }, { description: { contains: q } }] }),
    ...(scope === 'mine' && (req.user.role === 'LECTURER' ? { lecturerId: req.user.id } : { enrollments: { some: { userId: req.user.id } } })),
  };
  const courses = await prisma.course.findMany({ where, include: include(req.user.id), orderBy: { createdAt: 'desc' } });
  res.json(courses.map((c) => shape(c, req.user.id)));
}));

router.post('/', requireRole('LECTURER'), wrap(async (req, res) => {
  const { code, title, description } = req.body;
  if (!code || !title || !description) return res.status(400).json({ message: 'Code, title and description are required.' });
  const dup = await prisma.course.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (dup) return res.status(409).json({ message: 'A course with this code already exists.' });
  const course = await prisma.course.create({
    data: { code: code.trim().toUpperCase(), title: title.trim(), description: description.trim(), lecturerId: req.user.id },
    include: include(req.user.id),
  });
  res.status(201).json(shape(course, req.user.id));
}));

router.get('/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);

  // Fetch course with materials + all enrollments (for owner's student list)
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      lecturer: { select: { id: true, name: true } },
      _count: { select: { enrollments: true, materials: true } },
      materials: {
        orderBy: { createdAt: 'desc' },
        include: { uploader: { select: { id: true, name: true } } },
      },
      enrollments: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!course) return res.status(404).json({ message: 'Course not found.' });

  const isOwner = course.lecturerId === req.user.id;
  // Check if the requesting user is enrolled
  const enrolled = course.enrollments.some((e) => e.userId === req.user.id);
  // Lecturers can always download; students need to be enrolled
  const canAccess = isOwner || enrolled || req.user.role === 'LECTURER';

  const materialList = course.materials.map(({ filename, ...m }) => ({
    ...m,
    uploaderName: m.uploader?.name || null,
    uploaderId: m.uploader?.id || null,
    uploader: undefined,
  }));

  // Only expose full student list to the course owner
  const enrollmentList = isOwner
    ? course.enrollments.map((e) => ({
        studentId: e.user.id,
        studentName: e.user.name,
        studentEmail: e.user.email,
        enrolledAt: e.createdAt,
      }))
    : undefined;

  res.json({
    id: course.id,
    code: course.code,
    title: course.title,
    description: course.description,
    createdAt: course.createdAt,
    lecturer: course.lecturer,
    lecturerId: course.lecturerId,
    students: course._count.enrollments,
    materials: course._count.materials,
    enrolled,
    isOwner,
    canAccess,
    materialList,
    enrollmentList,
  });
}));

router.delete('/:id', requireRole('LECTURER'), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const course = await prisma.course.findUnique({ where: { id }, include: { materials: true } });
  if (!course) return res.status(404).json({ message: 'Course not found.' });
  if (course.lecturerId !== req.user.id) return res.status(403).json({ message: 'You can only delete your own courses.' });
  await prisma.course.delete({ where: { id } });
  await Promise.all(course.materials.map((m) => removeFile(m.filename)));
  res.json({ message: 'Course deleted.' });
}));

router.post('/:id/enroll', requireRole('STUDENT'), wrap(async (req, res) => {
  const courseId = Number(req.params.id);
  if (!(await prisma.course.findUnique({ where: { id: courseId } }))) return res.status(404).json({ message: 'Course not found.' });
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: req.user.id, courseId } }, update: {}, create: { userId: req.user.id, courseId },
  });
  res.json({ message: 'Enrolled.' });
}));

router.delete('/:id/enroll', requireRole('STUDENT'), wrap(async (req, res) => {
  await prisma.enrollment.deleteMany({ where: { userId: req.user.id, courseId: Number(req.params.id) } });
  res.json({ message: 'Unenrolled.' });
}));

router.post('/:id/materials', requireRole('LECTURER'), upload.single('file'), wrap(async (req, res) => {
  const courseId = Number(req.params.id);
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!req.file) return res.status(400).json({ message: 'Choose a file to upload.' });
  if (!course || course.lecturerId !== req.user.id) {
    await removeFile(req.file.filename);
    return res.status(403).json({ message: 'You can only upload to your own courses.' });
  }
  const title = (req.body.title || '').trim() || req.file.originalname;
  const material = await prisma.material.create({
    data: {
      title, description: req.body.description?.trim() || null, filename: req.file.filename,
      originalName: req.file.originalname, mimetype: req.file.mimetype, size: req.file.size,
      courseId, uploaderId: req.user.id,
    },
  });
  res.status(201).json(material);
}));

export default router;
