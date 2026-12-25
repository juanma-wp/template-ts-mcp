import { z } from 'zod';
import { MAX_ECHO_MESSAGE_LENGTH } from '../config.js';
import { textResult, type ToolTextResult } from './result.js';

export const echoInputSchema = z
  .object({
    message: z
      .string()
      .min(1)
      .max(MAX_ECHO_MESSAGE_LENGTH)
      .describe('Text to echo back. Maximum 4000 characters.'),
  })
  .strict();

export type EchoInput = z.infer<typeof echoInputSchema>;

export function handleEcho(input: EchoInput): ToolTextResult {
  return textResult(input.message);
}
