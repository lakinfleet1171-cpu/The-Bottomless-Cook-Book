import { GoogleGenAI } from "@google/genai";
import type { Recipe, jsPDFWithAutoTable } from '../types';

// Initialize the Gemini client for image generation
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// Generates a placeholder image using Gemini if one isn't provided.
const generatePlaceholderImage = async (recipeName: string): Promise<string | null> => {
    try {
        console.log(`Generating placeholder image for: ${recipeName}`);
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: `Professional food photography of "${recipeName}". A vibrant, appetizing, high-quality photo with a clean, simple background.`,
            config: {
              numberOfImages: 1,
              outputMimeType: 'image/jpeg',
              aspectRatio: '16:9',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            // Returns the raw base64 string
            return response.generatedImages[0].image.imageBytes;
        }
        return null;
    } catch(e) {
        console.error("Error generating placeholder image with Gemini:", e);
        return null;
    }
}

// Helper to fetch an image from a URL and convert it to a Base64 string.
const getBase64ImageFromURL = async (url: string): Promise<string | null> => {
  try {
    // FIX: Use a CORS proxy to prevent "Failed to fetch" errors when loading images from external domains.
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
    const response = await fetch(proxyUrl);
    if (!response.ok) {
        console.error(`Failed to fetch image: ${response.status} ${response.statusText}`);
        return null;
    }
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = (error) => {
        console.error("FileReader error:", error);
        reject(null);
      };
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error("Error fetching image for PDF:", error);
    return null;
  }
};


// Helper function to format numeric quantities for the PDF.
const formatPdfQuantity = (quantity: number | null): string => {
  if (quantity === null) return '';
  // Round to 2 decimal places and remove trailing .00 if it's a whole number.
  const fixed = quantity.toFixed(2);
  if (fixed.endsWith('.00')) {
    return fixed.substring(0, fixed.length - 3);
  }
  return Number(fixed).toString(); // Use Number to remove trailing zeros e.g. 1.50 -> 1.5
};

export const generateRecipePdf = async (recipe: Recipe): Promise<void> => {
  const doc = new jspdf.jsPDF({ unit: 'pt' }) as jsPDFWithAutoTable;
  const pageHeight = doc.internal.pageSize.height;
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let yPos = margin;

  // --- Image Handling ---
  let imageDataUrl: string | null = null;
  if (recipe.imageUrl) {
    imageDataUrl = await getBase64ImageFromURL(recipe.imageUrl);
  } else {
    // If no URL, try generating an image with Gemini
    const generatedBase64 = await generatePlaceholderImage(recipe.recipeName);
    if (generatedBase64) {
      // Create a data URL from the base64 string
      imageDataUrl = `data:image/jpeg;base64,${generatedBase64}`;
    }
  }

  // Fallback to picsum if both URL fetch and AI generation fail
  if (!imageDataUrl) {
    const placeholderUrl = `https://picsum.photos/seed/${encodeURIComponent(recipe.recipeName)}/800/400`;
    imageDataUrl = await getBase64ImageFromURL(placeholderUrl);
  }

  if (imageDataUrl) {
    try {
        const imgProps = doc.getImageProperties(imageDataUrl);
        const availableWidth = pageWidth - (margin * 2);
        const imgHeight = (imgProps.height * availableWidth) / imgProps.width;
        
        doc.addImage(imageDataUrl, 'JPEG', margin, yPos, availableWidth, imgHeight);
        yPos += imgHeight + 35; // Add generous space after image
    } catch (e) {
        console.error("jsPDF could not add the image:", e);
    }
  }

  // --- Header ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text(recipe.recipeName, pageWidth / 2, yPos, { align: 'center', maxWidth: pageWidth - margin * 2 });
  yPos += 40;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(12);
  const descriptionLines = doc.splitTextToSize(recipe.description, pageWidth - margin * 2 - 40);
  doc.text(descriptionLines, pageWidth / 2, yPos, { align: 'center' });
  yPos += descriptionLines.length * 12 + 30;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  const details = `Prep: ${recipe.prepTime} | Cook: ${recipe.cookTime} | Servings: ${recipe.servings}`;
  doc.text(details, pageWidth / 2, yPos, { align: 'center' });
  yPos += 40;

  // --- Ingredients ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Ingredients', margin, yPos);
  yPos += 20;

  const ingredientsBody = recipe.ingredients.map(ing => {
    const quantityStr = formatPdfQuantity(ing.quantity);
    const unitStr = ing.unit || '';
    const nameStr = ing.name;
    return [`${quantityStr} ${unitStr} ${nameStr}`.trim()];
  });

  doc.autoTable({
    startY: yPos,
    head: [['']],
    body: ingredientsBody,
    theme: 'plain',
    headStyles: {
      drawCell: () => false,
    },
    styles: {
      font: 'helvetica',
      fontSize: 11,
      cellPadding: 4,
    },
    margin: { left: margin },
    didDrawPage: (data) => {
        yPos = data.cursor?.y ?? margin;
    }
  });
  
  yPos = doc.lastAutoTable.finalY + 40;


  // --- Instructions ---
  if (yPos > pageHeight - 80) { // Check if there's enough space for the header
      doc.addPage();
      yPos = margin;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Instructions', margin, yPos);
  yPos += 20;
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  recipe.instructions.forEach((step, index) => {
    const stepText = `${index + 1}. ${step}`;
    const stepLines = doc.splitTextToSize(stepText, pageWidth - margin * 2 - 20);
    
    if (yPos + stepLines.length * 12 > pageHeight - margin) {
        doc.addPage();
        yPos = margin;
    }

    doc.text(stepLines, margin + 5, yPos);
    yPos += stepLines.length * 12 + 12; // Increased space between steps
  });
  
  const safeFilename = recipe.recipeName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  doc.save(`${safeFilename}.pdf`);
};