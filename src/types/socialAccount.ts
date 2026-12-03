export type SocialAccount = {
  id: string;
  network: string | null;
  name: string | null;
  username: string | null;
  status: string | null;
  has_posting_schedule: boolean | null;
  timezone: string | null;
};
