import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  Terminal,
  X,
} from 'lucide-react';

interface LauncherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEV_APP_URL =
  'https://ais-dev-7swxgig33o4xqdlx22yfox-1023560755140.europe-west2.run.app';
const SHARED_APP_URL =
  'https://ais-pre-7swxgig33o4xqdlx22yfox-1023560755140.europe-west2.run.app';

function buildBatContent(appUrl: string, watchdog: boolean): string {
  const cleanUrl = appUrl.trim() || DEV_APP_URL;

  const lines = [
    '@echo off',
    `set "APP_URL=${cleanUrl}"`,
  ];

  if (watchdog) {
    lines.push(
      'set "PROFILE_DIR=%LocalAppData%\\SohbetV3_AppProfile"',
      ':LOOP',
      'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (start "" /wait "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --user-data-dir="%PROFILE_DIR%" & goto RETRY)',
      'if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (start "" /wait "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --user-data-dir="%PROFILE_DIR%" & goto RETRY)',
      'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (start "" /wait "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --user-data-dir="%PROFILE_DIR%" & goto RETRY)',
      'if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" (start "" /wait "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --user-data-dir="%PROFILE_DIR%" & goto RETRY)',
      'start "" "%APP_URL%"',
      'exit /b',
      ':RETRY',
      'timeout /t 3 /nobreak >nul',
      'goto LOOP',
    );
  } else {
    lines.push(
      'where msedge >nul 2>&1 && (start "" msedge --app="%APP_URL%" & exit /b)',
      'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" & exit /b)',
      'if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" & exit /b)',
      'where chrome >nul 2>&1 && (start "" chrome --app="%APP_URL%" & exit /b)',
      'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" & exit /b)',
      'if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" (start "" "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" & exit /b)',
      'start "" "%APP_URL%"',
    );
  }

  return lines.join('\r\n');
}

function downloadFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function LauncherModal({ isOpen, onClose }: LauncherModalProps) {
  const currentOrigin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : DEV_APP_URL;

  const [targetUrl, setTargetUrl] = useState(currentOrigin);
  const [sharedUrl, setSharedUrl] = useState(SHARED_APP_URL);
  const [sharedLive, setSharedLive] = useState<boolean | null>(null);
  const [checkingShared, setCheckingShared] = useState(false);
  const [watchdog, setWatchdog] = useState(false);
  const [copied, setCopied] = useState(false);

  const checkSharedStatus = useCallback(async () => {
    setCheckingShared(true);
    try {
      const res = await fetch('/api/shared-status', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          live?: boolean;
          sharedUrl?: string;
        };
        if (data.sharedUrl) setSharedUrl(data.sharedUrl);
        setSharedLive(Boolean(data.live));
      } else {
        setSharedLive(null);
      }
    } catch {
      setSharedLive(null);
    } finally {
      setCheckingShared(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      void checkSharedStatus();
    }
  }, [isOpen, checkSharedStatus]);

  const batContent = useMemo(
    () => buildBatContent(targetUrl, watchdog),
    [targetUrl, watchdog],
  );

  if (!isOpen) return null;

  const isDevUrl = targetUrl.includes('ais-dev-');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(batContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launcher-modal-title"
    >
      <div className="bg-[#313338] border border-[#1F2023] rounded-xl max-w-2xl w-full overflow-hidden text-[#DBDEE1] shadow-2xl">
        <div className="px-6 py-4 border-b border-[#1F2023] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-[#B5BAC1]" />
            <h2
              id="launcher-modal-title"
              className="text-base font-bold text-white"
            >
              Sohbet v3 — Windows Masaüstü (.bat)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1.5 text-[#B5BAC1] hover:text-white rounded-md hover:bg-[#383A40] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="launcher-url"
                className="block text-xs font-semibold text-[#B5BAC1]"
              >
                Sohbet v3 Linki
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTargetUrl(currentOrigin)}
                  className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                    targetUrl === currentOrigin
                      ? 'bg-[#5865F2] border-[#5865F2] text-white'
                      : 'bg-[#2B2D31] border-[#3F4147] text-[#B5BAC1] hover:text-white'
                  }`}
                >
                  Cari Link (İndi işləyir)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetUrl(sharedUrl);
                    void checkSharedStatus();
                  }}
                  className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                    targetUrl === sharedUrl
                      ? 'bg-[#5865F2] border-[#5865F2] text-white'
                      : 'bg-[#2B2D31] border-[#3F4147] text-[#B5BAC1] hover:text-white'
                  }`}
                >
                  {sharedLive === false
                    ? '7/24 Link (Deploy gözləyir)'
                    : 'Paylaşılan 7/24 Link'}
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                id="launcher-url"
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                className="flex-1 px-3 py-2 text-xs font-mono bg-[#1E1F22] border border-[#1F2023] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#5865F2]"
              />
              <a
                href={targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#DBDEE1] bg-[#2B2D31] hover:bg-[#383A40] border border-[#3F4147] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>Aç</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {isDevUrl ? (
              <p className="text-xs text-[#F0B232]">
                Cari test linki indi tam işləyir (AI Studio açıq olduğu müddətcə). 7/24 açıq link üçün AI Studio-nun yuxarı sağ küncündəki <strong>Deploy / Share</strong> düyməsini basıb tətbiqi yayımlayın.
              </p>
            ) : sharedLive === false ? (
              <div className="p-3 rounded-lg bg-[#F23F43]/15 border border-[#F23F43]/40 text-xs text-[#FCA5A5] flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F0B232]" />
                  <span>
                    Google serveri bu linkə (<code className="font-mono text-white">ais-pre-...</code>) <strong>404 Page not found</strong> qaytarır, çünki tətbiq hələ AI Studio-dan <strong>Deploy / Publish</strong> edilməyib. Yuxarı sağdakı raket/Share menyusundan <strong>Deploy app</strong> edin, sonra <strong>Yoxla</strong> basın.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void checkSharedStatus()}
                  disabled={checkingShared}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-[#2B2D31] hover:bg-[#383A40] text-white rounded border border-[#3F4147] shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${checkingShared ? 'animate-spin' : ''}`} />
                  <span>Yoxla</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#23A55A]">
                {sharedLive
                  ? 'Paylaşılan 7/24 link aktivdir və işləyir.'
                  : 'Bu link Deploy / Publish edildikdən sonra 7/24 işləyir.'}
              </p>
            )}
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#B5BAC1] cursor-pointer">
            <input
              type="checkbox"
              checked={watchdog}
              onChange={(e) => setWatchdog(e.target.checked)}
              className="h-4 w-4 rounded border-[#4E5058] bg-[#1E1F22] text-[#5865F2]"
            />
            <span>Watchdog döngüsü (pəncərə bağlandıqda avtomatik yenidən aç — əlavə konsol pəncərəsi saxlayır)</span>
          </label>

          <div className="border border-[#1F2023] rounded-lg overflow-hidden">
            <div className="px-3.5 py-2 bg-[#2B2D31] border-b border-[#1F2023] flex items-center justify-between">
              <span className="text-xs font-mono text-[#B5BAC1]">Sohbet-v3.bat</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#DBDEE1] bg-[#383A40] border border-[#4E5058] rounded-md hover:bg-[#404249] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#23A55A]" />
                    <span>Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Kopyala</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3.5 text-[11px] font-mono bg-[#1E1F22] text-[#DBDEE1] overflow-x-auto max-h-48">
              <code>{batContent}</code>
            </pre>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#2B2D31] border-t border-[#1F2023] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#DBDEE1] hover:underline cursor-pointer"
          >
            Bağla
          </button>
          <button
            type="button"
            onClick={() => downloadFile('Sohbet-v3.bat', batContent)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#5865F2] hover:bg-[#4752C4] rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Sohbet-v3.bat Yüklə</span>
          </button>
        </div>
      </div>
    </div>
  );
}
