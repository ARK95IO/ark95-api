import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { publishToQueue } from '../config/rabbitmq';

const router = Router();
const prisma = new PrismaClient();

// Request a new report (sent to worker for PDF generation)
router.post('/generate', async (req, res) => {
  const { type, filters } = req.body;

  const report = await prisma.report.create({
    data: { type, filters, status: 'pending' },
  });

  // Send to worker via RabbitMQ
  await publishToQueue('report.generate', { reportId: report.id, type, filters });

  res.status(202).json({ reportId: report.id, status: 'pending' });
});

router.get('/:id/status', async (req, res) => {
  const report = await prisma.report.findUnique({
    where: { id: req.params.id },
    select: { id: true, status: true, fileUrl: true },
  });
  if (!report) return res.status(404).json({ message: 'Not found' });
  res.json(report);
});

export default router;
