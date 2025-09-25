import { Router } from "express";
import {
  createBook,
  getBooks,
  getBookById,
  updateBook,
  deleteBook,
  borrowBook,
  getUserBorrowedBooks,
  getAllBorrowedBooks,
  returnBook,
} from "../controllers/books.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

router.get("/", getBooks);

// Borrowed routes FIRST
router.get("/user/borrowed", requireAuth, getUserBorrowedBooks);
router.get("/borrowed", requireAuth, getAllBorrowedBooks);

// Dynamic routes AFTER
router.get("/:id", getBookById);

// Protected: create/update/delete/borrow
router.post("/", requireAuth, createBook);
router.put("/:id", requireAuth, updateBook);
router.delete("/:id", requireAuth, deleteBook);
router.post("/:id/borrow", requireAuth, borrowBook);
router.post("/return/:id", requireAuth, returnBook);

export default router;
