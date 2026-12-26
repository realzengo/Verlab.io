// Fields and buttons on the white auth column. Inputs are 16px on phones so iOS
// doesn't zoom on focus, 15px from sm up.
export const AUTH_INPUT_CLASSES =
  "h-12 w-full rounded-[14px] bg-[#f1f2f4] px-4 text-base text-[#0c0c0c] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.04)] outline-none transition-[background-color,box-shadow] duration-200 ease-out placeholder:text-[#8a8f99] hover:bg-[#ebecef] focus:bg-white focus:shadow-[inset_0_0_0_1.5px_#1a4bff,0_0_0_4px_rgba(26,75,255,0.12)] sm:text-[15px]";

export const AUTH_LABEL_CLASSES = "text-[13px] font-medium text-[#52565f]";

export const AUTH_OAUTH_BUTTON_CLASSES =
  "vs-edge flex h-12 w-full items-center justify-center gap-2.5 rounded-[14px] text-[15px] font-semibold tracking-[-0.01em] text-[#0c0c0c] outline-none focus-visible:ring-4 focus-visible:ring-[#1a4bff]/20 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

export const AUTH_SIGNIN_BUTTON_CLASSES =
  "vs-btn h-12! w-full text-[15px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1a4bff]/35 disabled:pointer-events-none disabled:opacity-60";

export const AUTH_PRIMARY_BUTTON_CLASSES = AUTH_SIGNIN_BUTTON_CLASSES;
