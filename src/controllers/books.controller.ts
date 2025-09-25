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
  const id = Number(req.params.id);
  const book = await prisma.book.findUnique({ where: { id } });
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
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
  const userId = (req as any).user.userId;

  // Find the borrow record
  const borrowRecord = await prisma.borrowRecord.findFirst({
    where: {
      id: borrowRecordId,
      userId: userId,
      returnedAt: null // Only active borrows
    },
    include: {
      book: true
    }
  });

  if (!borrowRecord) {
    return res.status(404).json({ error: 'Borrow record not found or already returned' });
  }

  try {
    // Use transaction to ensure both operations succeed or fail together
    const result = await prisma.$transaction(async (tx) => {
      // Increment available copies
      const updatedBook = await tx.book.update({
        where: { id: borrowRecord.bookId },
        data: { available: { increment: 1 } }
      });

      // Mark borrow record as returned
      const returnedRecord = await tx.borrowRecord.update({
        where: { id: borrowRecordId },
        data: { returnedAt: new Date() },
        include: {
          book: true
        }
      });

      return { book: updatedBook, borrowRecord: returnedRecord };
    });

    res.json({ message: 'Book returned successfully', book: result.book });
  } catch (error) {
    console.error('Return transaction failed:', error);
    res.status(500).json({ error: 'Failed to return book' });
  }
}