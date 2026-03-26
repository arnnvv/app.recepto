export type Comment = {
  id: string;
  comment: string;
  author: {
    name: string;
    photo_url: string | null;
  };
  created_at: string;
  updated_at: string;
};
