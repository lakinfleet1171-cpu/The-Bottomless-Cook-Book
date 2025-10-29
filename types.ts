
export interface Ingredient {
  quantity: number | null;
  unit: string;
  name: string;
}

export type RecipeDifficulty = 'Easy' | 'Medium' | 'Hard';
export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Dessert';
export type MealTypeFilter = 'Any' | MealType;


export interface Recipe {
  recipeName: string;
  description: string;
  prepTime: string;
  cookTime: string;
  servings: number;
  ingredients: Ingredient[];
  instructions: string[];
  imageUrl: string | null;
  difficulty: RecipeDifficulty;
  cost: number;
  mealType: MealType;
}

export interface GroundingChunk {
  web: {
    uri: string;
    title: string;
  };
}

// This makes the jsPDF library available globally in TypeScript
// and extends it with the autoTable plugin functionality.
// FIX: Correctly define the jspdf global namespace and jsPDF class with its methods to resolve type errors.
declare global {
  namespace jspdf {
    class jsPDF {
      constructor(options?: any);
      internal: {
        pageSize: {
          height: number;
          getWidth: () => number;
        };
      };
      setFont(fontName: string, fontStyle: string): this;
      setFontSize(size: number): this;
      text(
        text: string | string[],
        x: number,
        y: number,
        options?: any,
      ): this;
      splitTextToSize(text: string, maxWidth: number): string[];
      addPage(): this;
      save(filename: string): void;
      autoTable(options: any): this;
      readonly lastAutoTable: { finalY: number };
      addImage(imageData: string, format: string, x: number, y: number, width: number, height: number): this;
      getImageProperties(imageData: string): { width: number, height: number };
    }
  }
}

export type jsPDFWithAutoTable = jspdf.jsPDF;