import { Router } from "express";
import {
  createBook,
  getBooks,
  getBookById,
  updateBook,
  deleteBook,
  borrowBook,
} from "../controllers/books.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

// Public: get all books or one book
router.get("/", getBooks);
router.get("/:id", getBookById);

// Protected: create/update/delete/borrow
router.post("/", requireAuth, createBook);
router.put("/:id", requireAuth, updateBook);
router.delete("/:id", requireAuth, deleteBook);
router.post("/:id/borrow", requireAuth, borrowBook);

export default router;
