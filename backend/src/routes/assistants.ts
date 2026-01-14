import express, { Request, Response } from 'express';
import Assistant from '../models/Assistant.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import {
  createOpenAIAssistant,
  updateOpenAIAssistant,
  deleteOpenAIAssistant,
} from '../services/openai.js';

const router = express.Router();

router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
    }

    const assistants = await Assistant.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .select('-__v');

    res.status(200).json({
      success: true,
      assistants,
    });
  } catch (error: any) {
    console.error('Get assistants error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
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
    console.error('Get assistant error:', error);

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

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
    }

    const { name, description, model, temperature, systemPrompt } = req.body;

    if (!name || !model || temperature === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, model, and temperature are required',
      });
    }

    let openaiAssistantId: string;
    try {
      openaiAssistantId = await createOpenAIAssistant({
        name,
        description,
        model,
        instructions: systemPrompt,
        temperature,
      });
    } catch (openaiError: any) {
      console.error('OpenAI creation error:', openaiError);
      return res.status(500).json({
        success: false,
        message: openaiError.message || 'Failed to create assistant in OpenAI',
      });
    }

    const assistant = new Assistant({
      name,
      description,
      model,
      temperature,
      systemPrompt,
      userId: req.user.userId,
      openaiAssistantId,
    });

    await assistant.save();

    res.status(201).json({
      success: true,
      message: 'Assistant created successfully',
      assistant,
    });
  } catch (error: any) {
    console.error('Create assistant error:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err: any) => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
});

router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
    }

    const { id } = req.params;
    const { name, description, model, temperature, systemPrompt } = req.body;

    const assistant = await Assistant.findOne({
      _id: id,
      userId: req.user.userId,
    });

    if (!assistant) {
      return res.status(404).json({
        success: false,
        message: 'Assistant not found',
      });
    }

    const updateData: Partial<{
      name: string;
      description: string;
      model: string;
      instructions: string;
      temperature: number;
    }> = {};

    if (name !== undefined) {
      assistant.name = name;
      updateData.name = name;
    }
    if (description !== undefined) {
      assistant.description = description;
      updateData.description = description;
    }
    if (model !== undefined) {
      assistant.model = model;
      updateData.model = model;
    }
    if (temperature !== undefined) {
      assistant.temperature = temperature;
      updateData.temperature = temperature;
    }
    if (systemPrompt !== undefined) {
      assistant.systemPrompt = systemPrompt;
      updateData.instructions = systemPrompt;
    }

    if (assistant.openaiAssistantId && Object.keys(updateData).length > 0) {
      try {
        await updateOpenAIAssistant(assistant.openaiAssistantId, {
          name: updateData.name ?? assistant.name,
          description: updateData.description ?? assistant.description,
          model: updateData.model ?? assistant.model,
          instructions: updateData.instructions ?? assistant.systemPrompt,
          temperature: updateData.temperature ?? assistant.temperature,
        });
      } catch (openaiError: any) {
        console.error('OpenAI update error:', openaiError);
      }
    }

    await assistant.save();

    res.status(200).json({
      success: true,
      message: 'Assistant updated successfully',
      assistant,
    });
  } catch (error: any) {
    console.error('Update assistant error:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err: any) => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }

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

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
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
    });

    if (!assistant) {
      return res.status(404).json({
        success: false,
        message: 'Assistant not found',
      });
    }

    if (assistant.openaiAssistantId) {
      try {
        await deleteOpenAIAssistant(assistant.openaiAssistantId);
      } catch (openaiError: any) {
        console.error('OpenAI delete error:', openaiError);
      }
    }

    await Assistant.findOneAndDelete({
      _id: id,
      userId: req.user.userId,
    });

    res.status(200).json({
      success: true,
      message: 'Assistant deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete assistant error:', error);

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

export default router;

