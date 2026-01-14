import express, { Request, Response } from 'express';
import Assistant from '../models/Assistant.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { streamChatCompletion, getChatCompletion } from '../services/openai.js';

const router = express.Router();

// GET endpoint to fetch assistant details for chat
router.get('/assistant/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
    }

    const { id } = req.params;

    const assistant = await Assistant.findOne({
      _id: id,
      userId: req.user.userId,
    }).select('-__v');

    if (!assistant) {
      return res.status(404).json({
        success: false,
        message: 'Assistant not found',
      });
    }

    res.status(200).json({
      success: true,
      assistant,
    });
  } catch (error: any) {
    console.error('Get assistant for chat error:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid assistant ID',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
});

// POST endpoint to stream chat messages
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
    }

    const { assistantId, message, messages: conversationHistory, stream } = req.body;

    if (!assistantId || !message) {
      return res.status(400).json({
        success: false,
        message: 'Assistant ID and message are required',
      });
    }

    // Verify assistant belongs to user
    const assistant = await Assistant.findOne({
      _id: assistantId,
      userId: req.user.userId,
    });

    if (!assistant) {
      return res.status(404).json({
        success: false,
        message: 'Assistant not found',
      });
    }

    // If stream is false or not provided, return non-streaming response
    if (stream === false) {
      try {
        const response = await getChatCompletion({
          assistant,
          message,
          conversationHistory: conversationHistory || [],
        });

        return res.status(200).json({
          success: true,
          response,
        });
      } catch (error: any) {
        console.error('Chat completion error:', error);
        return res.status(500).json({
          success: false,
          message: error.message || 'Internal server error. Please try again later.',
        });
      }
    }

    // Set headers for Server-Sent Events (SSE)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable buffering for nginx

    // Stream the chat completion
    await streamChatCompletion({
      assistant,
      message,
      conversationHistory: conversationHistory || [],
      onChunk: (chunk: string) => {
        // Send chunk as SSE
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      },
      onComplete: (fullResponse: string) => {
        // Send completion signal
        res.write(`data: ${JSON.stringify({ done: true, response: fullResponse })}\n\n`);
        res.end();
      },
      onError: (error: Error) => {
        // Send error as SSE
        res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
        res.end();
      },
    });
  } catch (error: any) {
    console.error('Chat streaming error:', error);

    // If headers haven't been sent, send JSON error
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Internal server error. Please try again later.',
      });
    }

    // Otherwise, send error via SSE
    res.write(`data: ${JSON.stringify({ error: error.message || 'Internal server error' })}\n\n`);
    res.end();
  }
});

export default router;

