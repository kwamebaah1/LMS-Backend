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


// borrow: decrement available (if available > 0)
export async function borrowBook(req: Request, res: Response) {
const id = Number(req.params.id);
const book = await prisma.book.findUnique({ where: { id } });
if (!book) return res.status(404).json({ error: 'Book not found' });
if (book.available <= 0) return res.status(400).json({ error: 'No copies available' });


const updated = await prisma.book.update({ where: { id }, data: { available: book.available - 1 } });
res.json(updated);
}