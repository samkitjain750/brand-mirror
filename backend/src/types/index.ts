import type { Role } from '../db/enums.js';
import { Request } from 'express';

export type { Role } from '../db/enums.js';

export interface JwtPayload {
  userId: string;
  role: Role;
  username: string;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

export interface EditorPlaceholder {
  id: string;
  type: 'MFG_LOGO' | 'RET_LOGO' | 'MFG_ADDRESS' | 'RET_ADDRESS' | 'TEXT' | 'IMAGE' | 'SHAPE';
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  styles?: {
    fontSize?: number | string;
    color?: string;
    fontWeight?: string;
    fontStyle?: string;
    textDecoration?: string;
    fontFamily?: string;
    align?: 'left' | 'center' | 'right';
    size?: 'square' | 'landscape';
    imageUrl?: string;
  };
}

export interface EditorJson {
  canvasWidth: number;
  canvasHeight: number;
  placeholders: EditorPlaceholder[];
}

export const DEFAULT_EDITOR_JSON: EditorJson = {
  canvasWidth: 600,
  canvasHeight: 600,
  placeholders: [
    {
      id: 'mfg-logo',
      type: 'MFG_LOGO',
      x: 5,
      y: 5,
      width: 15,
      height: 15,
      text: 'MFG LOGO',
      styles: { align: 'center', size: 'square' },
    },
    {
      id: 'ret-logo',
      type: 'RET_LOGO',
      x: 80,
      y: 5,
      width: 15,
      height: 15,
      text: 'RET LOGO',
      styles: { align: 'center', size: 'square' },
    },
    {
      id: 'ret-name',
      type: 'TEXT',
      x: 35,
      y: 10,
      width: 30,
      height: 5,
      text: 'Retailer Name',
      styles: {
        color: '#000000',
        fontSize: 14,
        fontWeight: '600',
        fontStyle: 'normal',
        textDecoration: 'none',
        fontFamily: 'Inter',
        align: 'center',
      },
    },
    {
      id: 'ret-addr',
      type: 'RET_ADDRESS',
      x: 20,
      y: 86,
      width: 60,
      height: 5,
      text: 'RET ADDRESS',
      styles: {
        color: '#000000',
        fontSize: 12,
        fontWeight: 'normal',
        fontStyle: 'normal',
        textDecoration: 'none',
        fontFamily: 'Inter',
        align: 'center',
      },
    },
    {
      id: 'ret-phone',
      type: 'TEXT',
      x: 35,
      y: 93,
      width: 30,
      height: 4,
      text: 'Retailer Phone',
      styles: {
        color: '#000000',
        fontSize: 12,
        fontWeight: 'normal',
        fontStyle: 'normal',
        textDecoration: 'none',
        fontFamily: 'Inter',
        align: 'center',
      },
    },
  ],
};
