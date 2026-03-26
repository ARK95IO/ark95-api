import { Router } from 'express';
import { uploadToS3 } from '../config/s3';

const router = Router();

router.post('/', async (req, res) => {
  // In a real app, use multer. Simplified for boilerplate.
  const filename = `uploads/${Date.now()}-file.bin`;
  const url = await uploadToS3(filename, Buffer.from(''), 'application/octet-stream');
  res.json({ url });
});

export default router;
