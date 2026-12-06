"use client";

import { useContext, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GoogleAuthProvider,
  OAuthProvider,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, storage } from "@/firebaseConfig";
import { userContext } from "@/components/context/context";
import "@/styles/auth.css";

const initialForm = {
  username: "",
  name: "",
  email: "",
  phone: "",
  address: "",
  pincode: "",
  password: "",
  confirmPassword: "",
};

function firebaseMessage(error) {
  const messages = {
    "auth/invalid-credential":
      "Those sign-in details don’t match an account. Please try again.",
    "auth/user-not-found":
      "No account was found with those details. Create an account to continue.",
    "auth/wrong-password": "That password doesn’t match this account.",
    "auth/email-already-in-use":
      "An account already exists with this email address. Sign in instead.",
    "auth/weak-password":
      "Choose a stronger password with at least 8 characters.",
    "auth/invalid-phone-number":
      "Enter a valid phone number with its country code.",
    "auth/invalid-app-credential":
      "Firebase could not verify the security check. Refresh the page and try again. If it continues, check the app's authorized domain in Firebase Authentication settings.",
    "auth/too-many-requests":
      "Too many attempts. Please wait a little and try again.",
    "auth/popup-closed-by-user":
      "The sign-in window was closed before completion.",
    "auth/unauthorized-domain":
      "This website is not yet enabled for Firebase sign-in. Add its domain in Firebase Authentication settings.",
  };
  return (
    messages[error?.code] ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

export default function StoreAuthPage({ mode: initialMode }) {
  const router = useRouter();
  const { setUser } = useContext(userContext);
  const [mode, setMode] = useState(initialMode);
  const [authMode, setAuthMode] = useState("phone");
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [verification, setVerification] = useState(null);
  const captcha = useRef(null);
  const verifier = useRef(null);

  useEffect(
    () => () => {
      verifier.current?.clear();
      if (photoUrl.startsWith("blob:")) URL.revokeObjectURL(photoUrl);
    },
    [photoUrl],
  );

  useEffect(() => setMode(initialMode), [initialMode]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const setSignedInUser = async (user, profile) => {
    const userRef = doc(db, "users", user.uid);
    const snapshot = await getDoc(userRef);
    const savedProfile = snapshot.exists()
      ? snapshot.data()
      : {
          uid: user.uid,
          name: user.displayName || profile?.name || "",
          username: user.email?.split("@")[0] || "",
          email: user.email || "",
          phone: user.phoneNumber || "",
          address: "",
          pincode: "",
          profilePhotoUrl: user.photoURL || "",
        };
    if (!snapshot.exists())
      await setDoc(userRef, savedProfile, { merge: true });
    localStorage.setItem("uid", user.uid);
    setUser(savedProfile);
    router.push("/");
  };

  const signInSocial = async (providerName) => {
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const provider =
        providerName === "google"
          ? new GoogleAuthProvider()
          : new OAuthProvider("apple.com");
      if (providerName === "google")
        provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);
      await setSignedInUser(result.user);
    } catch (err) {
      console.error("Social sign-in failed:", err);
      setError(firebaseMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const validateSignup = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Enter your full name.";
    if (!form.username.trim() || !/^[a-zA-Z0-9]+$/.test(form.username.trim()))
      nextErrors.username = "Use letters and numbers only, with no spaces.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      nextErrors.email = "Enter a valid email address.";
    if (!/^[6-9]\d{9}$/.test(form.phone))
      nextErrors.phone = "Enter a valid 10-digit Indian mobile number.";
    if (form.address.trim().split(/\s+/).length < 4)
      nextErrors.address = "Add your house, street, locality, and city.";
    if (!/^[1-9]\d{5}$/.test(form.pincode))
      nextErrors.pincode = "Enter a valid 6-digit pincode.";
    if (form.password.length < 8)
      nextErrors.password = "Use at least 8 characters.";
    if (form.password !== form.confirmPassword)
      nextErrors.confirmPassword = "Passwords don’t match.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!validateSignup()) return;
    setLoading(true);
    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        form.email.trim(),
        form.password,
      );
      const displayName = form.name.trim();
      await updateProfile(credential.user, { displayName });
      let uploadedPhoto = "";
      if (photo) {
        const photoRef = ref(
          storage,
          `profile/${credential.user.uid}/${photo.name}`,
        );
        await uploadBytes(photoRef, photo);
        uploadedPhoto = await getDownloadURL(photoRef);
      }
      const profile = {
        uid: credential.user.uid,
        username: form.username.trim(),
        name: displayName,
        email: form.email.trim(),
        phone: `+91${form.phone}`,
        address: form.address.trim(),
        pincode: form.pincode,
        profilePhotoUrl: uploadedPhoto,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, "users", credential.user.uid), profile, {
        merge: true,
      });
      localStorage.setItem("uid", credential.user.uid);
      setUser(profile);
      router.push("/");
    } catch (err) {
      console.error("Account creation failed:", err);
      setError(firebaseMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const getRecaptcha = () => {
    if (!captcha.current)
      throw new Error(
        "The phone verification box is not ready. Refresh the page and try again.",
      );
    if (!verifier.current)
      verifier.current = new RecaptchaVerifier(auth, captcha.current, {
        size: "normal",
      });
    return verifier.current;
  };

  const sendOtp = async () => {
    setError("");
    setNotice("");
    const normalizedPhone = form.phone.replace(/[\s()-]/g, "");
    const phoneNumber = normalizedPhone.startsWith("+")
      ? normalizedPhone
      : `+91${normalizedPhone}`;
    if (!/^\+\d{10,15}$/.test(phoneNumber)) {
      setError("Enter a valid mobile number, including country code.");
      return;
    }
    setLoading(true);
    try {
      const appVerifier = getRecaptcha();
      await appVerifier.render();
      const confirmation = await signInWithPhoneNumber(
        auth,
        phoneNumber,
        appVerifier,
      );
      setVerification(confirmation);
      setOtpSent(true);
      setNotice("A verification code has been sent to your phone.");
    } catch (err) {
      console.error("OTP request failed:", err);
      verifier.current?.clear();
      verifier.current = null;
      setError(
        err?.code === "auth/operation-not-allowed"
          ? "Phone sign-in is not enabled for this Firebase project yet. Please contact the store administrator."
          : firebaseMessage(err),
      );
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (!verification)
        throw new Error("Request a new verification code to continue.");
      const result = await verification.confirm(otp.trim());
      await setSignedInUser(result.user);
    } catch (err) {
      console.error("OTP verification failed:", err);
      setError(
        err.code
          ? firebaseMessage(err)
          : err.message || "That code is invalid. Try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        form.email.trim(),
        form.password,
      );
      await setSignedInUser(credential.user);
    } catch (err) {
      console.error("Login failed:", err);
      setError(firebaseMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    setError("");
    setNotice("");
    if (!form.email.trim()) {
      setError("Enter your email address first, then choose forgot password.");
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, form.email.trim());
      setNotice("Password reset link sent. Check your email inbox.");
    } catch (err) {
      console.error("Password reset failed:", err);
      setError(firebaseMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const previewPhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file for your profile photo.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Profile photos must be smaller than 4 MB.");
      return;
    }
    setPhoto(file);
    setPhotoUrl(URL.createObjectURL(file));
    setError("");
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    if (nextMode === "signup") router.replace("/createAccount");
    else router.replace("/login");
  };

  const label = (text, required = false) => (
    <span>
      {text}
      {required && <b className="auth-required"> *</b>}
    </span>
  );
  const fieldError = (name) =>
    errors[name] && <small className="auth-field-error">{errors[name]}</small>;
  const socials = (
    <div className="auth-socials">
      <button
        type="button"
        onClick={() => signInSocial("google")}
        disabled={loading}
      >
        <i className="bi bi-google" aria-hidden="true" />
        <span>Continue with Google</span>
      </button>
      <button
        type="button"
        onClick={() => signInSocial("apple")}
        disabled={loading}
      >
        <i className="bi bi-apple" aria-hidden="true" />
        <span>Continue with Apple</span>
      </button>
    </div>
  );
  const messages = (
    <>
      {error && (
        <div className="auth-message error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="auth-message success" role="status">
          {notice}
        </div>
      )}
    </>
  );

  return (
    <main className={`auth-page auth-${mode}`}>
      {mode === "login" ? (
        <div className="auth-login-layout">
          <section className="auth-photo">
            <Image
              src="/stitch-assets/hd/desktop/story-atelier.jpg"
              alt="A tailor cutting fabric in the Sonipat workshop"
              fill
              priority
              sizes="(max-width: 860px) 100vw, 55vw"
            />
            <div className="auth-photo-scrim" />
            <div className="auth-photo-copy">
              <h1>Clothes made in Sonipat</h1>
              <p>
                Cut and stitched in our Gyaspur workshop and shipped across
                India. Sign in to see your orders and saved items.
              </p>
            </div>
          </section>
          <section className="auth-panel">
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected="true"
                className="active"
                onClick={() => switchMode("login")}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="false"
                onClick={() => switchMode("signup")}
              >
                Create account
              </button>
            </div>
            <h2>Sign in</h2>
            <p className="auth-intro">
              Use your mobile number or email address.
            </p>
            {messages}
            {authMode === "phone" ? (
              <form
                onSubmit={
                  otpSent
                    ? verifyOtp
                    : (e) => {
                        e.preventDefault();
                        sendOtp();
                      }
                }
              >
                <div className="auth-field">
                  <label htmlFor="auth-phone">Mobile number</label>
                  <div className="auth-input-wrap">
                    <span className="auth-prefix">+91</span>
                    <input
                      id="auth-phone"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="98765 43210"
                      value={form.phone}
                      name="phone"
                      onChange={updateField}
                      required
                    />
                  </div>
                </div>
                {otpSent && (
                  <div className="auth-field">
                    <label htmlFor="auth-otp">Verification code</label>
                    <input
                      id="auth-otp"
                      className="auth-input"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="6-digit code"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      required
                    />
                  </div>
                )}
                <div ref={captcha} className="auth-recaptcha" />
                <button className="auth-primary" type="submit" disabled={loading}>
                  {loading
                    ? "Please wait…"
                    : otpSent
                      ? "Verify and sign in"
                      : "Send code"}
                </button>
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => {
                    setAuthMode("email");
                    setOtpSent(false);
                    setError("");
                  }}
                >
                  Use email and password instead
                </button>
              </form>
            ) : (
              <form onSubmit={handlePasswordLogin}>
                <div className="auth-field">
                  <label htmlFor="auth-email">Email</label>
                  <input
                    id="auth-email"
                    className="auth-input"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={form.email}
                    onChange={updateField}
                    required
                  />
                </div>
                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="auth-password">Password</label>
                    <button type="button" className="auth-link" onClick={resetPassword}>
                      Forgot password?
                    </button>
                  </div>
                  <input
                    id="auth-password"
                    className="auth-input"
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    value={form.password}
                    onChange={updateField}
                    required
                  />
                </div>
                <button className="auth-primary" type="submit" disabled={loading}>
                  {loading ? "Signing in…" : "Sign in"}
                </button>
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => {
                    setAuthMode("phone");
                    setError("");
                  }}
                >
                  Use a mobile code instead
                </button>
              </form>
            )}
            <div className="auth-divider">
              <span>or</span>
            </div>
            {socials}
            <p className="auth-assurance">
              <Link href="/termsConditions">Terms</Link> and{" "}
              <Link href="/privacyPolicy">privacy</Link>. Need help? Call{" "}
              <a href="tel:+918307949189">+91 83079 49189</a>
            </p>
          </section>
        </div>
      ) : (
        <div className="auth-signup-layout">
          <header className="auth-signup-heading">
            <h1>Create account</h1>
            <p>
              Already have an account?{" "}
              <button type="button" className="auth-link" onClick={() => switchMode("login")}>
                Sign in
              </button>
            </p>
          </header>
          <div className="auth-signup-grid">
            <aside className="auth-aside">
              <div className="auth-photo">
                <Image
                  src="/stitch-assets/hd/desktop/story-atelier.jpg"
                  alt="A tailor at work in the Kumar Fashion workshop"
                  fill
                  sizes="(max-width: 860px) 100vw, 36vw"
                />
              </div>
              <ul className="auth-facts">
                <li>
                  <i className="bi bi-truck" aria-hidden="true" />
                  <span>
                    <b>Shipping across India</b>
                    <small>Free above ₹999</small>
                  </span>
                </li>
                <li>
                  <i className="bi bi-arrow-repeat" aria-hidden="true" />
                  <span>
                    <b>7-day returns</b>
                    <small>Doorstep pickup</small>
                  </span>
                </li>
                <li>
                  <i className="bi bi-telephone" aria-hidden="true" />
                  <span>
                    <b>Support</b>
                    <small>+91 83079 49189, 10am to 8pm</small>
                  </span>
                </li>
              </ul>
            </aside>
            <section className="auth-panel auth-signup-card">
              {messages}
              {socials}
              <div className="auth-divider">
                <span>or use your email</span>
              </div>
              <form className="auth-signup-form" onSubmit={handleSignup} noValidate>
                <fieldset className="auth-form-section">
                  <legend>Your details</legend>
                  <label className="auth-photo-field">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={previewPhoto}
                    />
                    <span className="auth-photo-preview">
                      {photoUrl ? (
                        <img src={photoUrl} alt="Profile photo preview" />
                      ) : (
                        <i className="bi bi-person" aria-hidden="true" />
                      )}
                    </span>
                    <span>
                      <b>{photo ? photo.name : "Add a profile photo"}</b>
                      <small>Optional. PNG, JPG or WEBP, up to 4 MB</small>
                    </span>
                  </label>
                  <div className="auth-fields-grid">
                    <div className="auth-field">
                      <label htmlFor="signup-name">{label("Full name", true)}</label>
                      <input id="signup-name" className="auth-input" name="name" autoComplete="name" value={form.name} onChange={updateField} />
                      {fieldError("name")}
                    </div>
                    <div className="auth-field">
                      <label htmlFor="signup-username">{label("Username", true)}</label>
                      <input id="signup-username" className="auth-input" name="username" autoComplete="username" placeholder="Letters and numbers" value={form.username} onChange={updateField} />
                      {fieldError("username")}
                    </div>
                    <div className="auth-field">
                      <label htmlFor="signup-email">{label("Email", true)}</label>
                      <input id="signup-email" className="auth-input" type="email" name="email" autoComplete="email" placeholder="name@example.com" value={form.email} onChange={updateField} />
                      {fieldError("email")}
                    </div>
                    <div className="auth-field">
                      <label htmlFor="signup-phone">{label("Mobile number", true)}</label>
                      <div className="auth-input-wrap">
                        <span className="auth-prefix">+91</span>
                        <input id="signup-phone" inputMode="tel" name="phone" autoComplete="tel-national" placeholder="98765 43210" value={form.phone} onChange={updateField} />
                      </div>
                      {fieldError("phone")}
                    </div>
                  </div>
                </fieldset>
                <fieldset className="auth-form-section">
                  <legend>Delivery address</legend>
                  <div className="auth-field">
                    <label htmlFor="signup-address">{label("House, street, locality and city", true)}</label>
                    <input id="signup-address" className="auth-input" name="address" autoComplete="street-address" value={form.address} onChange={updateField} />
                    {fieldError("address")}
                  </div>
                  <div className="auth-field auth-pincode">
                    <label htmlFor="signup-pincode">{label("Pincode", true)}</label>
                    <input id="signup-pincode" className="auth-input" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="131029" value={form.pincode} onChange={updateField} />
                    {fieldError("pincode")}
                  </div>
                </fieldset>
                <fieldset className="auth-form-section">
                  <legend>Password</legend>
                  <div className="auth-fields-grid">
                    <div className="auth-field">
                      <label htmlFor="signup-password">{label("Password", true)}</label>
                      <input id="signup-password" className="auth-input" type="password" name="password" autoComplete="new-password" minLength={8} value={form.password} onChange={updateField} />
                      <small className="auth-hint">At least 8 characters</small>
                      {fieldError("password")}
                    </div>
                    <div className="auth-field">
                      <label htmlFor="signup-confirm">{label("Confirm password", true)}</label>
                      <input id="signup-confirm" className="auth-input" type="password" name="confirmPassword" autoComplete="new-password" value={form.confirmPassword} onChange={updateField} />
                      {fieldError("confirmPassword")}
                    </div>
                  </div>
                </fieldset>
                <label className="auth-consent">
                  <input type="checkbox" required />
                  <span>
                    I accept the <Link href="/termsConditions">terms and conditions</Link> and{" "}
                    <Link href="/privacyPolicy">privacy policy</Link>, and agree to receive updates from Kumar Fashion.
                  </span>
                </label>
                <button className="auth-primary" type="submit" disabled={loading}>
                  {loading ? "Creating your account…" : "Create account"}
                </button>
              </form>
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
