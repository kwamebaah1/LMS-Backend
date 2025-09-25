import { Request, Response } from 'express';
import { prisma } from '../prismaClient';

export async function createBook(req: Request, res: Response) {
  const { title, isbn, author, total, publishedYear, genre } = req.body;
  if (!title || !isbn || !author || typeof total !== 'number') {
    return res.status(400).json({ error: 'title, isbn, author and total (number) are required' });
  }

  const book = await prisma.book.create({
    data: { title, isbn, author, total, available: total, publishedYear, genre },
  });

  res.status(201).json(book);
}

export async function getBooks(req: Request, res: Response) {
  const books = await prisma.book.findMany();
  res.json(books);
}

export async function getBookById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);

    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid book ID" });
    }

    const book = await prisma.book.findUnique({
      where: { id },
    });

    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    res.json(book);
  } catch (error) {
    console.error("Failed to fetch book:", error);
    res.status(500).json({ error: "Failed to fetch book" });
  }
}

export async function updateBook(req: Request, res: Response) {
  const id = Number(req.params.id);
  const payload = req.body;
  const book = await prisma.book.update({ where: { id }, data: payload }).catch(() => null);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
}

export async function deleteBook(req: Request, res: Response) {
  const id = Number(req.params.id);
  await prisma.book.delete({ where: { id } }).catch(() => null);
  res.json({ ok: true });
}

// Enhanced borrow function that creates a borrow record
export async function borrowBook(req: Request, res: Response) {
  const bookId = Number(req.params.id);
  const userId = (req as any).user.userId;

  // Check if book exists
  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book) return res.status(404).json({ error: 'Book not found' });
  
  if (book.available <= 0) return res.status(400).json({ error: 'No copies available' });

  // Check if user already has an active borrow for this book
  const existingBorrow = await prisma.borrowRecord.findFirst({
    where: {
      userId: userId,
      bookId: bookId,
      returnedAt: null // Only check active borrows (not returned)
    }
  });

  if (existingBorrow) {
    return res.status(400).json({ error: 'You have already borrowed this book' });
  }

  try {
    // Use transaction to ensure both operations succeed or fail together
    const result = await prisma.$transaction(async (tx) => {
      // Decrement available copies
      const updatedBook = await tx.book.update({
        where: { id: bookId },
        data: { available: { decrement: 1 } }
      });

      // Create borrow record
      const borrowRecord = await tx.borrowRecord.create({
        data: {
          userId: userId,
          bookId: bookId
        },
        include: {
          book: true,
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          }
        }
      });

      return { book: updatedBook, borrowRecord };
    });

    res.json(result.book);
  } catch (error) {
    console.error('Borrow transaction failed:', error);
    res.status(500).json({ error: 'Failed to borrow book' });
  }
}

// Add new function to get user's borrowed books
export async function getUserBorrowedBooks(req: Request, res: Response) {
  const userId = (req as any).user.userId;

  const borrowRecords = await prisma.borrowRecord.findMany({
    where: {
      userId: userId,
      returnedAt: null // Only active borrows
    },
    include: {
      book: true
    },
    orderBy: {
      borrowedAt: 'desc'
    }
  });

  res.json(borrowRecords);
}

// Add function to return a book
export async function returnBook(req: Request, res: Response) {
  const borrowRecordId = Number(req.params.id);

  const borrowRecord = await prisma.borrowRecord.findUnique({
    where: { id: borrowRecordId },
    include: { book: true },
  });

  if (!borrowRecord || borrowRecord.returnedAt) {
    return res.status(404).json({ error: "Borrow record not found or already returned" });
  }

  const updatedRecord = await prisma.borrowRecord.update({
    where: { id: borrowRecordId },
    data: {
      returnedAt: new Date(),
      book: { update: { available: { increment: 1 } } },
    },
    include: { book: true },
  });

  return res.json({ message: "Book returned successfully", book: updatedRecord.book });
}

// Get all borrowed books
export async function getAllBorrowedBooks(req: Request, res: Response) {
  try {
    const borrowRecords = await prisma.borrowRecord.findMany({
      where: {
        returnedAt: null
      },
      include: {
        book: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: {
        borrowedAt: 'desc'
      }
    });

    res.json(borrowRecords);
  } catch (error) {
    console.error('Failed to fetch all borrowed books:', error);
    res.status(500).json({ error: 'Failed to fetch borrowed books' });
  }
}
