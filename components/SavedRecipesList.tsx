
import React from 'react';
import type { Recipe } from '../types';

interface SavedRecipesListProps {
  recipes: Recipe[];
  onView: (recipe: Recipe) => void;
  onDelete: (recipeName: string) => void;
}

const SavedRecipesList: React.FC<SavedRecipesListProps> = ({ recipes, onView, onDelete }) => {
  if (recipes.length === 0) {
    return (
      <div className="text-center max-w-xl p-8 bg-white/60 backdrop-blur-sm rounded-2xl shadow-lg animate-fade-in">
        <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-16 w-16 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
        <h2 className="mt-4 font-serif text-2xl font-bold text-stone-700">Your Cookbook is Empty</h2>
        <p className="mt-2 text-stone-600">
          You haven't saved any recipes yet. Use the search to find a recipe and click the "Save Recipe" button to add it to your collection!
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto animate-fade-in">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {recipes.map((recipe) => (
          <div key={recipe.recipeName} className="bg-white rounded-xl shadow-lg overflow-hidden flex flex-col group transform hover:-translate-y-1 transition-transform duration-300">
            <div className="h-48 overflow-hidden">
                <img
                    src={recipe.imageUrl || `https://picsum.photos/seed/${encodeURIComponent(recipe.recipeName)}/400/300`}
                    alt={recipe.recipeName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => (e.currentTarget.src = `https://picsum.photos/seed/${encodeURIComponent(recipe.recipeName)}/400/300`)}
                />
            </div>
            <div className="p-4 flex flex-col flex-grow">
              <h3 className="font-serif font-bold text-lg text-stone-800 flex-grow">{recipe.recipeName}</h3>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => onView(recipe)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber-500 text-white font-bold text-sm rounded-lg shadow-md hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition-all duration-200"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    View
                </button>
                <button
                  onClick={() => onDelete(recipe.recipeName)}
                  className="px-3 py-2 bg-stone-200 text-stone-600 hover:bg-red-500 hover:text-white rounded-lg transition-colors duration-200"
                  aria-label={`Delete ${recipe.recipeName}`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SavedRecipesList;
