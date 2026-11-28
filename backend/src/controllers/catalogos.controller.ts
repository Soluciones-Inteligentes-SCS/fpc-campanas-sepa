import { Request, Response } from 'express';
import crypto from 'crypto';
import { saveStore, store } from '../repositories/store.repository';
import { hashPassword } from '../services/security.service';

export function createUsuario(req: Request, res: Response) {
  const { nombre, username, rol, activo, password } = req.body;
  const rawPassword =
    typeof password === 'string' && password.trim().length >= 8
      ? password.trim()
      : 'FpcSepa2026!';
  const nuevo = {
    id: `u-${crypto.randomUUID().slice(0, 6)}`,
    nombre,
    username,
    email: username.includes('@') ? username : `${username}@fpc.pe`,
    rol: rol || 'Promotor',
    activo: activo ?? true,
    passwordHash: hashPassword(rawPassword),
    requiere2FA: true,
    ultimoAcceso: null,
  };
  store.usuarios.push(nuevo);
  saveStore();
  const { passwordHash: _omitted, ...safeUser } = nuevo;
  return res.status(201).json(safeUser);
}

export function toggleUsuario(req: Request, res: Response) {
  const u = store.usuarios.find((x) => x.id === req.params.id);
  if (!u) return res.status(404).json({ error: 'NOT_FOUND' });
  u.activo = Boolean(req.body.activo);
  saveStore();
  const { passwordHash: _omitted, ...safeUser } = u;
  return res.json(safeUser);
}

export function createTipoCampana(req: Request, res: Response) {
  const { nombre } = req.body;
  const nuevo = {
    id: store.tiposCampana.length + 1,
    nombre,
    esCaravana: nombre.toLowerCase().includes('caravana'),
    activo: true,
  };
  store.tiposCampana.push(nuevo);
  saveStore();
  return res.status(201).json(nuevo);
}

export function toggleTipoCampana(req: Request, res: Response) {
  const item = store.tiposCampana.find((x) => x.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'NOT_FOUND' });
  item.activo = Boolean(req.body.activo);
  saveStore();
  return res.json(item);
}

export function createTamizaje(req: Request, res: Response) {
  const { nombre, subdetalles, color } = req.body as {
    nombre: string;
    subdetalles: string[];
    color?: string;
  };
  const id = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_');

  const exams = (subdetalles || []).map((s) => ({
    id: s
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '_'),
    name: s.trim(),
  }));

  const nuevo = {
    id,
    name: nombre,
    color: color || '#0F6E56',
    activo: true,
    abordadosHistoricos: 0,
    exams,
  };
  store.cancerTypes.push(nuevo);
  saveStore();
  return res.status(201).json(nuevo);
}

export function toggleTamizaje(req: Request, res: Response) {
  const item = store.cancerTypes.find((x) => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'NOT_FOUND' });
  item.activo = Boolean(req.body.activo);
  saveStore();
  return res.json(item);
}

export function createCeco(req: Request, res: Response) {
  const { codigo, proyecto, descripcion } = req.body;
  const nuevo = { codigo, proyecto, descripcion: descripcion || '', activo: true };
  store.cecos.push(nuevo);
  saveStore();
  return res.status(201).json(nuevo);
}

export function createEncuesta(req: Request, res: Response) {
  const { nombre, preguntas } = req.body as {
    nombre: string;
    preguntas: { texto: string; opciones: string[] }[];
  };
  const nextNum = store.surveys.length + 1;
  const id = `ENC-${String(nextNum).padStart(3, '0')}`;
  const questions = (preguntas || []).map((q, idx) => ({
    id: `${id}-${idx + 1}`,
    text: q.texto,
    type: 'SINGLE' as const,
    options: q.opciones.length > 0 ? q.opciones : ['Sí', 'No'],
  }));
  const nueva = { id, name: nombre, activo: true, questions };
  store.surveys.push(nueva);
  saveStore();
  return res.status(201).json(nueva);
}
