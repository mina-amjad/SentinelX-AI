import { useState, type FormEvent } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ShieldCheck, ArrowRight, Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import BinaryField from "@/components/BinaryField";
import CipherArtwork from "@/components/CipherArtwork";
import "./login.css";
import LanguageToggle from "@/components/LanguageToggle";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
  const { t, isEnglish } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(location.state?.demo ? "/soc-overview?demo=1" : "/soc-overview", { replace: true });
    } catch (err) {
      // fetch() rejects with a TypeError when the API cannot be reached at all.
      setError(
        err instanceof TypeError
          ? t("تعذّر الاتصال بالخادم")
          : t("البريد الإلكتروني أو كلمة المرور غير صحيحة")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="cipher-login">
      <header className="cipher-header">
        <div className="cipher-brand" dir="ltr"><ShieldCheck aria-hidden="true"/>Sentinel<span>X</span></div>
        <LanguageToggle/>
      </header>
      <div className="cipher-shell">
        <div className="cipher-visual">
          <BinaryField/>
          <CipherArtwork/>
          <div className="cipher-caption"><span className="cipher-line"/><h2>{isEnglish ? "Security Operations Center" : "مركز العمليات الأمنية"}</h2></div>
        </div>
        <section className="cipher-form" aria-labelledby="signin-title">
          <div className="cipher-key"><KeyRound size={24} aria-hidden="true"/></div>
          <h1 id="signin-title">{t("تسجيل الدخول")}</h1>
          <p>{isEnglish ? "Sign in with your SentinelX account to access your workspace." : "ادخل بحسابك في SentinelX للوصول إلى لوحة العمليات."}</p>
          <form onSubmit={handleLogin}>
            <label htmlFor="login-email">{t("البريد الإلكتروني")}</label>
            <div className="cipher-input"><Mail size={17} aria-hidden="true"/>
              <input id="login-email" dir="ltr" type="email" required autoComplete="username" placeholder="analyst@sentinelx.local"
                value={email} onChange={e=>setEmail(e.target.value)}/>
            </div>
            <label htmlFor="login-password">{t("كلمة المرور")}</label>
            <div className="cipher-input"><KeyRound size={17} aria-hidden="true"/>
              <input id="login-password" type={showPassword ? "text" : "password"} required autoComplete="current-password"
                value={password} onChange={e=>setPassword(e.target.value)}/>
              <button type="button" aria-label={isEnglish ? "Show password" : "عرض كلمة المرور"} aria-pressed={showPassword} onClick={()=>setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
              </button>
            </div>
            {error && <p role="alert" className="cipher-error">{error}</p>}
            <button type="submit" className="cipher-submit" disabled={submitting}>{submitting ? t("جارٍ تسجيل الدخول...") : t("دخول")}<ArrowRight size={18} aria-hidden="true"/></button>
          </form>
        </section>
      </div>
    </main>
  );
}
