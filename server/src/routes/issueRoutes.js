import { Router } from 'express';
import {
  createIssue,
  getIssues,
  updateIssue,
  deleteIssue,
} from '../controllers/issueController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/', createIssue);
router.get('/', getIssues);
router.put('/:id', updateIssue);
router.delete('/:id', deleteIssue);

export default router;
