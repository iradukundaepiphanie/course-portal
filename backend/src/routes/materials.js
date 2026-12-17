import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { prisma } from '../db.js';
import { auth, wrap } from '../middleware.js';
import { uploadDir } from './courses.js';

const router = Router();
router.use(auth);

// IMPORTANT: static routes must come before /:id param routes
router.get('/', wrap(async (req, res) => {
  const uid = req.user.id;
  const where = req.user.role === 'LECTURER'
    ? { uploaderId: uid }
    : { course: { enrollments: { some: { userId: uid } } } };
  const items = await prisma.material.findMany({
    where,
    take: 10,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, title: true, originalName: true, size: true, createdAt: true,
      downloads: true,
      courseId: true, course: { select: { code: true, title: true } },
    },
  });
  res.json(items);
}));

router.get('/stats/summary', wrap(async (req, res) => {
  const uid = req.user.id;
  if (req.user.role === 'LECTURER') {
    const [courses, materials, students] = await Promise.all([
      prisma.course.count({ where: { lecturerId: uid } }),
      prisma.material.count({ where: { uploaderId: uid } }),
      prisma.enrollment.count({ where: { course: { lecturerId: uid } } }),
    ]);
    return res.json([
      { label: 'Courses you teach', value: courses },
      { label: 'Materials shared', value: materials },
      { label: 'Enrolled students', value: students },
    ]);
  }
  // Student stats
  const [enrolled, available, totalCourses] = await Promise.all([
    prisma.enrollment.count({ where: { userId: uid } }),
    prisma.material.count({ where: { course: { enrollments: { some: { userId: uid } } } } }),
    prisma.course.count(),
  ]);
  res.json([
    { label: 'Courses you follow', value: enrolled },
    { label: 'Materials available', value: available },
    { label: 'Courses on the portal', value: totalCourses },
  ]);
}));

router.get('/:id/download', wrap(async (req, res) => {
  const material = await prisma.material.findUnique({
    where: { id: Number(req.params.id) },
    include: { course: true },
  });
  if (!material) return res.status(404).json({ message: 'Material not found.' });

  // Lecturers can always download; students must be enrolled
  if (req.user.role === 'STUDENT') {
    const enrolled = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId: material.courseId } },
    });
    if (!enrolled) return res.status(403).json({ message: 'Enroll in this course to download its materials.' });
  }

  const file = path.join(uploadDir, material.filename);
  if (!fs.existsSync(file)) return res.status(404).json({ message: 'The file is missing on the server.' });
  await prisma.material.update({ where: { id: material.id }, data: { downloads: { increment: 1 } } });
  res.download(file, material.originalName);
}));

router.delete('/:id', wrap(async (req, res) => {
  const material = await prisma.material.findUnique({ where: { id: Number(req.params.id) } });
  if (!material) return res.status(404).json({ message: 'Material not found.' });
  if (material.uploaderId !== req.user.id)
    return res.status(403).json({ message: 'You can only delete your own materials.' });
  await prisma.material.delete({ where: { id: material.id } });
  await fs.promises.unlink(path.join(uploadDir, material.filename)).catch(() => {});
  res.json({ message: 'Material deleted.' });
}));

export default router;
