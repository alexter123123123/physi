import { CHAPTERS } from '.';
import { check } from './check';

CHAPTERS.find((c) => c.mark === 'X')!.levels.forEach(check);
