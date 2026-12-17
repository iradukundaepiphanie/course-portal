import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('password123', 10);

  // Demo lecturers
  const lecturer1 = await prisma.user.upsert({
    where: { email: 'lecturer@demo.com' },
    update: {},
    create: { name: 'Dr. Grace Mukamana', email: 'lecturer@demo.com', password, role: 'LECTURER' },
  });

  const lecturer2 = await prisma.user.upsert({
    where: { email: 'lecturer2@demo.com' },
    update: {},
    create: { name: 'Prof. Jean Bosco Habimana', email: 'lecturer2@demo.com', password, role: 'LECTURER' },
  });

  // Demo students
  const student1 = await prisma.user.upsert({
    where: { email: 'student@demo.com' },
    update: {},
    create: { name: 'Jean Claude Niyonzima', email: 'student@demo.com', password, role: 'STUDENT' },
  });

  await prisma.user.upsert({
    where: { email: 'student2@demo.com' },
    update: {},
    create: { name: 'Denise Uwiduhaye', email: 'student2@demo.com', password, role: 'STUDENT' },
  });

  // Courses (4 total to match dashboard stat)
  const courses = [
    { code: 'CS101', title: 'Introduction to Programming', description: 'Core programming concepts: variables, control flow, functions and problem solving in Python.', lecturerId: lecturer1.id },
    { code: 'CS204', title: 'Database Systems', description: 'Relational modelling, SQL, normalization, transactions and database administration.', lecturerId: lecturer1.id },
    { code: 'CS310', title: 'Web Application Development', description: 'Building full-stack web applications with modern JavaScript, React and Node.js.', lecturerId: lecturer1.id },
    { code: 'MATH201', title: 'Discrete Mathematics', description: 'Logic, sets, relations, graphs, combinatorics and proof techniques for computer science.', lecturerId: lecturer2.id },
  ];

  const created = [];
  for (const data of courses) {
    const course = await prisma.course.upsert({ where: { code: data.code }, update: {}, create: data });
    created.push(course);
  }

  // Enroll student1 in first two courses so dashboard shows non-zero stats
  for (const course of created.slice(0, 2)) {
    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: student1.id, courseId: course.id } },
      update: {},
      create: { userId: student1.id, courseId: course.id },
    });
  }

  console.log('✅ Seeded successfully.');
  console.log('');
  console.log('Demo accounts (password: password123)');
  console.log('  Lecturer 1 : lecturer@demo.com');
  console.log('  Lecturer 2 : lecturer2@demo.com');
  console.log('  Student  1 : student@demo.com   (enrolled in CS101 + CS204)');
  console.log('  Student  2 : student2@demo.com');
}

main().finally(() => prisma.$disconnect());
