import { GenerativeModel, VertexAI } from '@google-cloud/vertexai';
import fs from 'fs';
import path from 'path';

// This function sets up the credentials and initializes the model.
// It's designed to run only once when the module is first imported.
const setupVertexAI = (): GenerativeModel => {
  // Check if the environment variable with the JSON content exists.
  if (process.env.GCP_CREDENTIALS) {
    const credentialsJson = process.env.GCP_CREDENTIALS;
    const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

    // The GOOGLE_APPLICATION_CREDENTIALS variable should point to a writable path.
    if (credentialsPath) {
      try {
        // Ensure the directory exists. In Vercel, /tmp is writable.
        const dir = path.dirname(credentialsPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        // Write the credentials JSON to the specified file path.
        fs.writeFileSync(credentialsPath, credentialsJson);
        console.log(`Successfully wrote credentials to ${credentialsPath}`);
      } catch (error) {
        console.error('Failed to write credentials file:', error);
        // If we can't write the file, we can't proceed with auth.
        throw new Error('Could not configure Google Cloud credentials.');
      }
    }

    try {
      // Parse the credentials to get necessary info like the project ID.
      const credentials = JSON.parse(credentialsJson);
      const project = credentials.project_id;
      const location = 'us-central1'; // A common default, adjust if needed for your resources.

      if (!project) {
        throw new Error(
          'The "project_id" was not found in the GCP_CREDENTIALS JSON.'
        );
      }

      // Initialize the Vertex AI client. It will automatically find and use the
      // credentials from the file path specified in GOOGLE_APPLICATION_CREDENTIALS.
      const vertex_ai = new VertexAI({ project, location });

      // Instantiate the generative model.
      return vertex_ai.getGenerativeModel({
        model: 'gemini-1.5-flash-001',
      });
    } catch (error) {
      console.error('Failed to initialize Vertex AI:', error);
      throw new Error('Could not initialize Vertex AI client.');
    }
  } else {
    console.warn(
      'GCP_CREDENTIALS environment variable is not set. Skipping Vertex AI configuration.'
    );
    // Return a mock object to prevent the application from crashing if the credentials
    // are not available (e.g., in a local development environment).
    return {
      generateContent: async () => {
        console.error(
          'Generative model is not initialized. Set the GCP_CREDENTIALS environment variable.'
        );
        // Return a response that mimics the expected structure to avoid breaking the UI.
        return Promise.resolve({
          response: {
            candidates: [
              {
                content: {
                  role: 'model',
                  parts: [{ text: 'Error: AI model is not configured.' }],
                },
                finishReason: 'OTHER',
                safetyRatings: [],
                tokenCount: 0,
              },
            ],
            usageMetadata: {
              totalTokenCount: 0,
              promptTokenCount: 0,
              candidatesTokenCount: 0,
            },
          },
        });
      },
    } as unknown as GenerativeModel;
  }
};

// Initialize the model when the module is loaded.
const generativeModel = setupVertexAI();

export { generativeModel };