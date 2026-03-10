export interface Category {
  id: string;
  name: string;
  created_at: string;
}

export interface Word {
  id: string;
  word_en: string;
  word_ua: string;
  example_text: string | null;
  image_url: string | null;
  category_id: string | null;
  category_name: string | null;
  created_at: string;
}
