export interface TelegramUser {
  id: number;
  is_bot: boolean;
  first_name: string;
  last_name?: string; // Made optional as some users don't have last names
  username?: string;  // Made optional as some users don't have usernames
  language_code?: string;
}

export interface TelegramChat {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  type: 'private' | 'group' | 'supergroup' | 'channel'; // Strongly typed chat types
}

export interface TelegramMessage {
  message_id: number;
  from: TelegramUser;
  chat: TelegramChat;
  date: number; // Unix timestamp
  text: string;
}

export interface TelegramCallbackQuery {
  id: string;
  from: TelegramUser;
  message?: TelegramMessage; 
  chat_instance: string;
  data: string; 
}

export interface TelegramButton {
  text: string;
  callback_data?: string; // Untuk Inline Keyboard
}

export interface BotUiPayload {
  template_type: 'inline_keyboard' | 'reply_keyboard';
  buttons: TelegramButton[][]; // Matrix array untuk baris & kolom tombol
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage; // Ubah jadi opsional
  callback_query?: TelegramCallbackQuery; // Tambahkan ini
}