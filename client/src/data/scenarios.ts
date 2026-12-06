import type { CefrLevel, Scenario } from '../types';

export const CEFR_LEVELS: Array<{ value: CefrLevel; label: string; subtitle: string }> = [
  { value: 'A1-A2', label: 'Beginner (A1–A2)', subtitle: 'Simple sentences & slower pace' },
  { value: 'B1-B2', label: 'Intermediate (B1–B2)', subtitle: 'Natural everyday fluency' },
  { value: 'C1-C2', label: 'Advanced (C1–C2)', subtitle: 'Nuanced idioms & debate' },
];

export const SCENARIOS: Scenario[] = [
  {
    id: 'daily-talk',
    title: 'Daily Small Talk',
    category: 'Everyday',
    description: 'Practice natural greetings, weekend plans, hobbies, and casual follow-up questions.',
    starterPrompt:
      'Have a warm, casual everyday English conversation about weekend plans, hobbies, or recent experiences.',
    aiOpener: "Hey there! Good to talk with you today. How's your week been going so far?",
    icon: 'Coffee',
  },
  {
    id: 'job-interview',
    title: 'Tech & General Job Interview',
    category: 'Career',
    description: 'Answer behavioral and role-specific interview questions clearly and confidently.',
    starterPrompt:
      'Act as a friendly hiring manager conducting a job interview. Ask one behavioral or experience question at a time.',
    aiOpener:
      "Thanks for joining me today! To kick things off, could you tell me a little about yourself and what excites you about this role?",
    icon: 'Briefcase',
  },
  {
    id: 'travel-airport',
    title: 'Travel & Hotel Check-in',
    category: 'Travel',
    description: 'Handle airport check-in, asking for directions, and hotel requests smoothly.',
    starterPrompt:
      'Roleplay as a helpful hotel front-desk receptionist or airport agent assisting a traveler.',
    aiOpener:
      'Welcome to the Grand Horizon Hotel! Do you have a reservation with us, or are you looking to book a room?',
    icon: 'Plane',
  },
  {
    id: 'ielts-speaking',
    title: 'IELTS / TOEFL Speaking',
    category: 'Exam Prep',
    description: 'Practice structured 1–2 minute answers with follow-up examiner questions.',
    starterPrompt:
      'Act as a supportive IELTS speaking examiner. Ask Part 1/Part 2 questions and follow up naturally.',
    aiOpener:
      "Let's begin your speaking practice. First, could you describe a skill you recently learned and why it was important to you?",
    icon: 'GraduationCap',
  },
  {
    id: 'business-meeting',
    title: 'Team Standup & Presentation',
    category: 'Workplace',
    description: 'Give concise project updates, explain blockers, and propose next steps.',
    starterPrompt:
      'Roleplay as a colleague in a daily team standup or product sync meeting.',
    aiOpener:
      "Morning! Let's do a quick sync. What did you focus on yesterday, and what's on your plate today?",
    icon: 'Presentation',
  },
  {
    id: 'custom-topic',
    title: 'Free Topic Conversation',
    category: 'Custom',
    description: 'Talk about anything you want — movies, AI, sports, or life goals.',
    starterPrompt:
      'Have an engaging open-ended conversation on any topic the learner chooses.',
    aiOpener:
      "I'm ready to chat about anything you'd like! What topic is on your mind today?",
    icon: 'Sparkles',
  },
];
