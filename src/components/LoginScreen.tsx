import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { Download, Hash, Lock, MessageSquare, ShieldCheck, Users } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

interface LoginScreenProps {
  onOpenLauncher: () => void;
}

export function LoginScreen({ onOpenLauncher }: LoginScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setErrorMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMessage('Giriş pəncərəsi bağlandı. Yenidən cəhd edin.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMessage(
          'Brauzer giriş pəncərəsini blokladı. Pop-up icazəsini aktiv edib yenidən yoxlayın.',
        );
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMessage(
          `Bu domen (${window.location.hostname}) Firebase Auth icazəli domenlərində deyil. Firebase Console > Authentication > Settings > Authorized domains bölməsinə əlavə edin.`,
        );
      } else if (code === 'auth/network-request-failed') {
        setErrorMessage('İnternet bağlantısı xətası. Bağlantını yoxlayıb yenidən cəhd edin.');
      } else {
        setErrorMessage(
          `Giriş zamanı xəta baş verdi${code ? ` (${code})` : ''}. Yenidən cəhd edin.`,
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1E1F22] text-[#DBDEE1] flex flex-col justify-between relative overflow-hidden">
      {/* Subtle architectural indigo atmospheric backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(88,101,242,0.22),_transparent_60%)]"
      />

      <header className="relative z-10 px-6 py-5 flex items-center justify-between gap-8 max-w-6xl w-full mx-auto">
        <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          Sohbet v3
        </span>

        <button
          type="button"
          onClick={onOpenLauncher}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#DBDEE1] bg-[#2B2D31] hover:bg-[#383A40] border border-[#3F4147] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Masaüstü (.bat)</span>
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[780px] bg-[#313338] border border-[#1F2023] rounded-xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Left: Login Form Zone */}
          <div className="md:col-span-7 p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-2 text-center md:text-left">
              <h1 className="text-2xl font-bold text-white tracking-tight [text-wrap:balance]">
                Yenidən xoş gəlmisiniz!
              </h1>
              <p className="text-sm text-[#B5BAC1] leading-relaxed">
                Söhbətə qoşulmaq, serverlər yaratmaq və dostlarınıza yazmaq üçün hesabınıza daxil olun.
              </p>
            </div>

            <div className="space-y-4">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={signingIn}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>{signingIn ? 'Daxil olunur...' : 'Google ilə Daxil Ol'}</span>
              </button>

              {errorMessage && (
                <div className="p-3 rounded-lg bg-[#F23F43]/15 border border-[#F23F43]/40 text-xs text-[#FCA5A5]">
                  {errorMessage}
                </div>
              )}

              <div className="pt-2 space-y-2.5 border-t border-[#3F4147]">
                <div className="flex items-center gap-2.5 text-xs text-[#B5BAC1]">
                  <Hash className="w-4 h-4 text-[#80848E] shrink-0" />
                  <span>Serverlər, mətn kanalları və dəvət kodları</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-[#B5BAC1]">
                  <MessageSquare className="w-4 h-4 text-[#80848E] shrink-0" />
                  <span>Şəxsi mesajlar (DM) və cavab vermə</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-[#B5BAC1]">
                  <ShieldCheck className="w-4 h-4 text-[#80848E] shrink-0" />
                  <span>7/24 bulud yaddaşı və avtomatik yenilənmə</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#949BA4]">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Təhlükəsiz Google hesabı ilə doğrulama</span>
            </div>
          </div>

          {/* Right: Desktop App & Community Summary */}
          <div className="md:col-span-5 bg-[#2B2D31] border-t md:border-t-0 md:border-l border-[#1F2023] p-8 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#5865F2] text-white flex items-center justify-center shadow-lg">
              <Users className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-white">
                Windows Masaüstü (.bat)
              </h2>
              <p className="text-xs text-[#B5BAC1] leading-relaxed">
                Sohbet v3-ü ayrı pəncərədə 7/24 açıq saxlamaq üçün masaüstü başladıcısını yükləyin.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenLauncher}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#383A40] hover:bg-[#404249] border border-[#4E5058] rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sohbet-v3.bat Hazırla</span>
            </button>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-6 py-4 text-center text-xs text-[#80848E]">
        Sohbet v3 · Real-time icma və mesajlaşma platforması
      </footer>
    </div>
  );
}
