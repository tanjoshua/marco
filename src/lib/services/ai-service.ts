import { openai } from '@ai-sdk/openai';
import { generateObject, generateText } from 'ai';
import { z } from 'zod';

const evaluationSchema = z.object({
  recommendation: z.enum(['move_to_next_stage', 'maybe', 'no']),
  justification: z.string(),
  analysis: z.object({
    strengths: z.array(z.string()),
    gaps: z.array(z.string()),
    skillMatch: z.number().min(0).max(100),
    experienceMatch: z.number().min(0).max(100)
  })
});

/**
 * Parses a resume document and extracts relevant information as markdown
 * Supports PDF, DOC, DOCX, TXT, and Markdown files
 */
export async function parseResume(resumeUrl: string) {
  try {
    // Download the resume content
    const response = await fetch(resumeUrl);
    if (!response.ok) {
      throw new Error('Failed to download resume');
    }

    // Get the content type from the response headers
    const contentType = response.headers.get('content-type') || '';
    
    // For text files, read directly as text
    if (contentType.includes('text/plain') || contentType.includes('text/markdown') || contentType.includes('text/x-markdown')) {
      const textContent = await response.text();
      
      // If it's already markdown, return as-is
      if (contentType.includes('markdown')) {
        return textContent;
      }
      
      // For plain text, format it nicely
      return `# Resume\n\n${textContent}`;
    }

    // For binary files (PDF, DOC, DOCX), use OpenAI to parse
    const fileData = await response.arrayBuffer();
    
    // Determine the correct MIME type for OpenAI
    let mimeType = 'application/pdf'; // default
    if (contentType.includes('application/msword')) {
      mimeType = 'application/msword';
    } else if (contentType.includes('application/vnd.openxmlformats-officedocument.wordprocessingml.document')) {
      mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }

    // Use OpenAI to parse the binary resume and return markdown
    const result = await generateText({
      model: openai.chat('gpt-4-turbo'),
      messages: [
        {
          role: 'system',
          content: 'You are a professional resume parser. Extract and format the information from resumes in clean, well-structured markdown format. Do not include anything not in the job application.'
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Please parse this resume.'
            },
            {
              type: 'file',
              data: Buffer.from(fileData),
              mimeType: mimeType,
            }
          ]
        }
      ]
    });

    return result.text;
  } catch (error) {
    console.error('Error parsing resume:', error);
    throw error;
  }
}

/**
 * Evaluates a job application using AI
 */
export async function evaluateApplication({
  parsedResume,
  jobTitle,
  jobDescription,
  applicantName,
  applicantEmail,
  systemPrompt
}: {
  parsedResume: string;
  jobTitle: string;
  jobDescription: string;
  applicantName: string;
  applicantEmail: string;
  systemPrompt: string | null;
}) {
  try {
    const defaultSystemPrompt = `You are an expert AI recruiter assistant. Your task is to evaluate job applications by:
1. Analyzing the candidate's qualifications against job requirements
2. Identifying strengths and potential gaps
3. Making a clear recommendation (move_to_next_stage, maybe, or no)
4. Providing detailed justification for your recommendation
5. Calculating skill and experience match percentages

Be objective, fair, and focus on relevant qualifications.`;

    const result = await generateObject({
      model: openai.chat('gpt-4-turbo'),
      schema: evaluationSchema,
      messages: [
        {
          role: 'system',
          content: systemPrompt || defaultSystemPrompt
        },
        {
          role: 'user',
          content: `Please evaluate this job application:

Job Title: ${jobTitle}

Job Description:
${jobDescription}

Applicant Name: ${applicantName}
Applicant Email: ${applicantEmail}

Resume Analysis:
${parsedResume}`
        }
      ]
    });

    const evaluation = result.object;
    return {
      recommendation: evaluation.recommendation,
      justification: evaluation.justification
    };
  } catch (error) {
    console.error('Error evaluating application:', error);
    throw error;
  }
} 