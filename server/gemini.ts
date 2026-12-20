import { GoogleGenAI } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export interface ParsedUnit {
  unitNumber: number;
  title: string;
  topics: string[];
}

export interface ParsedSubject {
  name: string;
  code: string;
  units: ParsedUnit[];
}

export async function parseSyllabusWithGemini(params: {
  text?: string;
  fileBase64?: string;
  fileMimeType?: string;
  branch?: string;
  year?: string;
  semester?: string;
}): Promise<ParsedSubject[]> {
  const ai = getGeminiClient();

  const contextLines = [
    `Branch: ${params.branch || 'CSE'}`,
    `Year: ${params.year || '2nd Year'}`,
    `Semester: ${params.semester || 'Sem 1'}`,
  ].join(' | ');

  const promptText = [
    `You are an academic curriculum parser for B.Tech engineering students (${contextLines}).`,
    'Extract all distinct academic subjects (exclude pure lab/attendance/credits boilerplate unless meaningful) and organize each subject into clean unit-wise topics.',
    'Keep subject names concise and recognizable (e.g., "Database Management Systems", "Operating Systems", "Computer Networks", "Data Structures & Algorithms").',
    'Limit to at most 8 subjects, at most 6 units per subject, and at most 8 concise topics per unit.',
    params.text ? `\nSyllabus text:\n${params.text.slice(0, 28000)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const inputBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'document'; mime_type: string; data: string }
  > = [];

  if (params.fileBase64 && params.fileMimeType) {
    if (params.fileMimeType === 'application/pdf') {
      inputBlocks.push({
        type: 'document',
        mime_type: 'application/pdf',
        data: params.fileBase64,
      });
    } else if (params.fileMimeType.startsWith('image/')) {
      inputBlocks.push({
        type: 'image',
        mime_type: params.fileMimeType,
        data: params.fileBase64,
      });
    }
  }

  inputBlocks.push({ type: 'text', text: promptText });

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'Extract clean, accurate engineering syllabus structure. Return strictly valid JSON matching the requested schema.',
    input: inputBlocks.length === 1 ? promptText : inputBlocks,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          subjects: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                code: { type: 'string' },
                units: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      unitNumber: { type: 'integer' },
                      title: { type: 'string' },
                      topics: {
                        type: 'array',
                        items: { type: 'string' },
                      },
                    },
                    required: ['unitNumber', 'title', 'topics'],
                  },
                },
              },
              required: ['name', 'code', 'units'],
            },
          },
        },
        required: ['subjects'],
      },
    },
  });

  const raw = interaction.output_text?.trim() || '{"subjects":[]}';
  const parsed = JSON.parse(raw) as { subjects?: ParsedSubject[] };
  return Array.isArray(parsed.subjects) ? parsed.subjects.slice(0, 8) : [];
}

export interface StudySummary {
  title: string;
  keyPoints: string[];
  formulasOrConcepts: string[];
  examTips: string[];
  quickRevision: string;
}

export async function summarizeTopicWithGemini(params: {
  subjectName: string;
  unitTitle?: string;
  videoTitle: string;
  topics?: string[];
  language?: string;
}): Promise<StudySummary> {
  const ai = getGeminiClient();

  const prompt = [
    `Create crisp, exam-oriented study notes for a B.Tech CSE student.`,
    `Subject: ${params.subjectName}`,
    params.unitTitle ? `Unit: ${params.unitTitle}` : '',
    `Lecture/Video: ${params.videoTitle}`,
    params.topics?.length ? `Related Syllabus Topics: ${params.topics.join(', ')}` : '',
    params.language ? `Keep explanations clear and accessible in English (helpful for ${params.language}-speaking students).` : '',
    'Provide 5-7 sharp key points, 3-5 core definitions/formulas/complexities/SQL/algorithms, 3 exam scoring tips, and a concise 2-sentence quick revision paragraph.',
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'You are an expert B.Tech Computer Science professor writing concise, high-yield exam revision notes. Return strictly valid JSON matching the schema.',
    input: prompt,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          keyPoints: { type: 'array', items: { type: 'string' } },
          formulasOrConcepts: { type: 'array', items: { type: 'string' } },
          examTips: { type: 'array', items: { type: 'string' } },
          quickRevision: { type: 'string' },
        },
        required: ['title', 'keyPoints', 'formulasOrConcepts', 'examTips', 'quickRevision'],
      },
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('Model returned an empty summary.');
  }
  return JSON.parse(raw) as StudySummary;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export async function generateQuizWithGemini(params: {
  subjectName: string;
  unitTitle?: string;
  videoTitle?: string;
  topics?: string[];
}): Promise<QuizQuestion[]> {
  const ai = getGeminiClient();

  const prompt = [
    `Generate exactly 5 multiple-choice exam practice questions for a B.Tech CSE student.`,
    `Subject: ${params.subjectName}`,
    params.unitTitle ? `Unit: ${params.unitTitle}` : '',
    params.videoTitle ? `Current Lecture: ${params.videoTitle}` : '',
    params.topics?.length ? `Syllabus Topics: ${params.topics.join(', ')}` : '',
    'Each question must have 4 distinct realistic options, a 0-based correctIndex (0..3), and a short clear explanation.',
    'Mix conceptual and university-exam/GATE-style analytical questions.',
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'You create accurate, university-level Computer Science MCQ quizzes. Return strictly valid JSON matching the schema.',
    input: prompt,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                question: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                correctIndex: { type: 'integer' },
                explanation: { type: 'string' },
              },
              required: ['id', 'question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: ['questions'],
      },
    },
  });

  const raw = interaction.output_text?.trim() || '{"questions":[]}';
  const parsed = JSON.parse(raw) as { questions?: QuizQuestion[] };
  return (parsed.questions || []).slice(0, 5).map((q, idx) => ({
    id: q.id || `q-${idx + 1}`,
    question: q.question,
    options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
    correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
    explanation: q.explanation,
  }));
}
