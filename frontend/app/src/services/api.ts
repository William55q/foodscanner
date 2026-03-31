import axios from 'axios';

const OCR_SERVICE_URL = 'http://localhost:8001';
const ANALYSIS_SERVICE_URL = 'http://localhost:8002';

export interface IngredientInfo {
  name: string;
  ingredient_type: string;
  in_database: boolean;
  category?: string;
  risk_level?: string;
  description?: string;
  adi_value?: number;
  function?: string;
  risk_description?: string;
}

export interface OCRResponse {
  success: boolean;
  image_id: string;
  ocr_text: string;
  ingredients: string[];
  additives: IngredientInfo[];
  unrecognized: string[];
}

export interface SearchSuggestion {
  name: string;
  ingredient_type: string;
  category?: string;
  risk_level?: string;
}

export const ocrService = {
  async extractIngredients(imageUri: string): Promise<OCRResponse> {
    const formData = new FormData();
    
    const filename = imageUri.split('/').pop() || 'image.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    formData.append('file', {
      uri: imageUri,
      name: filename,
      type,
    } as any);

    const response = await axios.post<OCRResponse>(
      `${OCR_SERVICE_URL}/api/v1/ocr/extract`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000,
      }
    );

    return response.data;
  },

  async getSearchSuggestions(query: string, limit: number = 10): Promise<SearchSuggestion[]> {
    const response = await axios.get<SearchSuggestion[]>(
      `${OCR_SERVICE_URL}/api/v1/search/suggestions`,
      {
        params: { q: query, limit },
      }
    );
    return response.data;
  },

  async searchIngredients(query: string, limit: number = 20): Promise<any[]> {
    const response = await axios.get(
      `${OCR_SERVICE_URL}/api/v1/search`,
      {
        params: { q: query, limit },
      }
    );
    return response.data;
  },
};

export const analysisService = {
  async analyzeIngredients(ingredients: string[]): Promise<any> {
    const response = await axios.post(
      `${ANALYSIS_SERVICE_URL}/api/v1/analysis/ingredients`,
      {
        ingredients,
        language: 'zh',
      }
    );
    return response.data;
  },
};
