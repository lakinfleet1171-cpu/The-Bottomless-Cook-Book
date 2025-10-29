
import React from 'react';

const RecipeSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-lg animate-fade-in overflow-hidden">
      <div className="w-full h-64 md:h-80 bg-stone-200 animate-pulse"></div>
      <div className="p-8 md:p-12">
        <header className="text-center mb-8 border-b pb-6 border-stone-200">
          <div className="h-10 bg-stone-200 rounded-md w-3/4 mx-auto animate-pulse mb-4"></div>
          <div className="h-4 bg-stone-200 rounded-md w-full max-w-2xl mx-auto animate-pulse"></div>
        </header>

        <div className="flex justify-center items-center gap-8 text-center text-stone-600 mb-10">
          <div className="h-6 bg-stone-200 rounded-md w-28 animate-pulse"></div>
          <div className="h-6 bg-stone-200 rounded-md w-28 animate-pulse"></div>
          <div className="h-6 bg-stone-200 rounded-md w-24 animate-pulse"></div>
          <div className="h-6 bg-stone-200 rounded-md w-24 animate-pulse"></div>
        </div>
        
        <div className="grid md:grid-cols-3 gap-12 mb-10">
          <div className="md:col-span-1">
            <div className="h-8 bg-stone-200 rounded-md w-1/2 mb-6 animate-pulse"></div>
            <div className="space-y-4">
              <div className="h-4 bg-stone-200 rounded-md w-full animate-pulse"></div>
              <div className="h-4 bg-stone-200 rounded-md w-5/6 animate-pulse"></div>
              <div className="h-4 bg-stone-200 rounded-md w-full animate-pulse"></div>
              <div className="h-4 bg-stone-200 rounded-md w-3/4 animate-pulse"></div>
              <div className="h-4 bg-stone-200 rounded-md w-5/6 animate-pulse"></div>
            </div>
          </div>
          <div className="md:col-span-2">
            <div className="h-8 bg-stone-200 rounded-md w-1/3 mb-6 animate-pulse"></div>
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="h-4 bg-stone-200 rounded-md w-full animate-pulse"></div>
                <div className="h-4 bg-stone-200 rounded-md w-5/6 animate-pulse"></div>
              </div>
              <div className="space-y-2">
                <div className="h-4 bg-stone-200 rounded-md w-full animate-pulse"></div>
                <div className="h-4 bg-stone-200 rounded-md w-full animate-pulse"></div>
                <div className="h-4 bg-stone-200 rounded-md w-3/4 animate-pulse"></div>
              </div>
               <div className="space-y-2">
                <div className="h-4 bg-stone-200 rounded-md w-5/6 animate-pulse"></div>
                <div className="h-4 bg-stone-200 rounded-md w-full animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecipeSkeleton;
