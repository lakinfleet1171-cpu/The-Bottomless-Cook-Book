
import { GoogleGenAI, Type } from "@google/genai";
import type { Recipe, GroundingChunk, RecipeDifficulty, MealTypeFilter } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// Helper to clean Gemini's response text
const cleanJsonString = (text: string): string => {
  // Remove markdown backticks and the 'json' language identifier
  const cleaned = text.replace(/```json/g, '').replace(/```/g, '');
  return cleaned.trim();
};

// FIX: Define a response schema to guarantee JSON output for the recipe.
const recipeSchema = {
    type: Type.OBJECT,
    properties: {
      recipeName: { type: Type.STRING, description: 'The name of the recipe.' },
      description: { type: Type.STRING, description: 'A short, enticing description of the dish.' },
      prepTime: { type: Type.STRING, description: 'e.g., "15 minutes"' },
      cookTime: { type: Type.STRING, description: 'e.g., "30 minutes"' },
      servings: { type: Type.NUMBER, description: 'The number of servings the recipe makes as an integer.' },
      difficulty: { type: Type.STRING, description: 'The difficulty level of the recipe, which must be one of: "Easy", "Medium", or "Hard".' },
      cost: { type: Type.NUMBER, description: 'The estimated total cost of all ingredients in USD, as a whole number.' },
      mealType: { type: Type.STRING, description: 'The type of meal, which must be one of: "Breakfast", "Lunch", "Dinner", or "Dessert".' },
      ingredients: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            quantity: { type: Type.NUMBER, description: "The numeric quantity. Use null if not applicable (e.g., 'a pinch')." },
            unit: { type: Type.STRING, description: "The unit of measurement (e.g., 'cup', 'tsp', 'large'). Can be an empty string if no unit." },
            name: { type: Type.STRING, description: "The name of the ingredient (e.g., 'all-purpose flour')." },
          },
          required: ['quantity', 'unit', 'name'],
        },
        description: 'An array of ingredients with structured quantity, unit, and name.'
      },
      instructions: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'An array of steps for the recipe.'
      },
      imageUrl: { type: Type.STRING, description: 'A URL for a high-quality, visually appealing food photography image of the finished dish. Can be null if no suitable image is found.' },
    },
    required: ['recipeName', 'description', 'prepTime', 'cookTime', 'servings', 'difficulty', 'cost', 'mealType', 'ingredients', 'instructions', 'imageUrl'],
};

export const fetchRecipe = async (query: string, mode: 'healthy' | 'big-backtivities', allergies: string[], difficulty: 'Any' | RecipeDifficulty, budget: number, mealType: MealTypeFilter): Promise<{ recipe: Recipe; sources: GroundingChunk[] }> => {
  const model = "gemini-2.5-flash";

  const modeDescriptor = mode === 'healthy' 
    ? "healthy and nutritious" 
    : "decadent, fun, and creative";
    
  const allergyInstruction = allergies.length > 0
    ? `IMPORTANT: The recipe must be completely free of the following ingredients (due to allergies or dislikes): ${allergies.join(', ')}.`
    : '';

  const difficultyInstruction = difficulty !== 'Any' ? `The recipe must have a difficulty level of "${difficulty}".` : '';

  const budgetInstruction = budget < 150 ? `The total estimated cost of all ingredients must be at or below ${budget} USD.` : '';

  const mealTypeInstruction = mealType !== 'Any' ? `The recipe must be a ${mealType.toLowerCase()}.` : '';

  const prompt = `Find a popular and well-rated ${modeDescriptor} recipe for "${query}". Provide a URL for a visually appealing food photography image. Structure the ingredients by separating the quantity, unit, and name. For quantities like 'a pinch' or 'to taste', the quantity should be null. The serving size should be a number. ${difficultyInstruction} ${allergyInstruction} ${budgetInstruction} ${mealTypeInstruction}`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: recipeSchema,
      },
    });

    const recipeJsonText = cleanJsonString(response.text);
    const recipeData: Recipe = JSON.parse(recipeJsonText);
    
    const sources: GroundingChunk[] = [];

    // Basic validation
    if (!recipeData.recipeName || !recipeData.ingredients || !recipeData.instructions) {
      throw new Error("Received incomplete recipe data from the API.");
    }

    return { recipe: recipeData, sources };
  } catch (error) {
    console.error("Error fetching or parsing recipe:", error);
    if (error instanceof SyntaxError) {
      throw new Error("Failed to understand the recipe format from the AI. Please try a different search.");
    }
    throw new Error("Could not find a recipe. Please try again or be more specific.");
  }
};

const suggestionsSchema = {
  type: Type.ARRAY,
  description: "A list of up to 10 diverse and interesting recipe ideas.",
  items: {
    type: Type.STRING
  }
};

export const fetchRecipeSuggestions = async (mode: 'healthy' | 'big-backtivities', allergies: string[], pantryIngredients: string[], mealType: MealTypeFilter): Promise<string[]> => {
  const model = "gemini-2.5-flash";
  const modeDescriptor = mode === 'healthy'
    ? 'healthy'
    : 'fun and indulgent';
    
  const allergyInstruction = allergies.length > 0
    ? `IMPORTANT: All suggestions must be completely free of the following ingredients (due to allergies or dislikes): ${allergies.join(', ')}.`
    : '';
  
  const mealTypeDescriptor = mealType !== 'Any' ? ` ${mealType.toLowerCase()}` : '';
  
  let prompt: string;
  if (pantryIngredients.length > 0) {
    prompt = `Generate a list of up to 10 diverse and interesting ${modeDescriptor}${mealTypeDescriptor} recipe ideas that prominently feature the following ingredients: ${pantryIngredients.join(', ')}. The recipes should be achievable with these core ingredients, but may assume common pantry staples are available. ${allergyInstruction}`;
  } else {
    prompt = `Generate a list of 10 diverse and interesting ${modeDescriptor}${mealTypeDescriptor} recipe ideas. Include a mix of cuisines and meal types (e.g., breakfast, lunch, dinner, dessert, snacks). ${allergyInstruction}`;
  }


  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: suggestionsSchema,
      },
    });

    const suggestionsJsonText = cleanJsonString(response.text);
    const suggestions: string[] = JSON.parse(suggestionsJsonText);

    if (!Array.isArray(suggestions) || suggestions.length === 0) {
      throw new Error("Received invalid suggestion data from the API.");
    }

    return suggestions;
  } catch (error) {
    console.error("Error fetching recipe suggestions:", error);
    throw new Error("Could not get recipe suggestions at this time. Please try again later.");
  }
};

// FIX: Implement and export the missing `getChatResponse` function for the chatbot.
type Message = {
    role: 'user' | 'model';
    text: string;
}

export const getChatResponse = async (messages: Message[], recipe: Recipe | null): Promise<string> => {
    const model = "gemini-2.5-flash";

    let systemInstruction = "You are a friendly and helpful cooking assistant chatbot named Chef. Your goal is to help users with their cooking questions. Be concise and encouraging.";

    if (recipe) {
        const recipeContext = `The user is currently looking at the recipe for "${recipe.recipeName}". Key details: Description: ${recipe.description}. Ingredients: ${recipe.ingredients.map(i => `${i.quantity || ''} ${i.unit || ''} ${i.name}`).join(', ')}.`;
        systemInstruction += `\n\nCONTEXT: ${recipeContext} Use this context to answer questions specifically about this recipe, such as substitutions, clarifications on steps, or cooking times.`;
    }

    // Map messages to Gemini's Content format for a multi-turn conversation
    const contents = messages.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.text }],
    }));

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: contents,
            config: {
                systemInstruction: systemInstruction,
            },
        });

        return response.text;
    } catch (error) {
        console.error("Error getting chat response from Gemini:", error);
        throw new Error("Sorry, I'm having trouble thinking right now. Please try again later.");
    }
};
