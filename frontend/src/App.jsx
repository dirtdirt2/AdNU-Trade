
import { useEffect, useState } from "react";
import { apiUrl } from "./api.js";
import LoginPage from "./LoginPage.jsx";
import RegisterPage from "./RegisterPage.jsx";
import HomePage from "./HomePage.jsx";
import TransactionPage from "./TransactionPage.jsx";
import MessagesPage from "./MessagesPage.jsx";
import ProfilePage from "./ProfilePage.jsx";
import AdminPage from "./AdminPage.jsx";
import NotificationsPage from "./NotificationsPage.jsx";
import CartPage from "./CartPage.jsx";

const getInitialRoute = () => {
  const hash = window.location.hash;
  return !hash || hash === "#/" ? "#/home" : hash;
};

export default function App() {
  const [route, setRoute] = useState(getInitialRoute);
  const [adminAccess, setAdminAccess] = useState(() =>
    getInitialRoute() === "#/admin" ? "checking" : "not-admin"
  );

  useEffect(() => {
    let adminCheckId = 0;

    const onChange = async () => {
      const currentHash = window.location.hash || "#/home";
      const checkId = ++adminCheckId;

      // The app root now opens the public marketplace.
      if (currentHash === "#/") {
        window.location.hash = "#/home";
        return;
      }

      const protectedRoutes = [
        "#/listings",
        "#/saved",
        "#/cart",
        "#/transactions",
        "#/transaction",
        "#/profile",
        "#/admin",
        "#/notifications",
      ];

      const isProtectedRoute =
        protectedRoutes.includes(currentHash) ||
        currentHash.startsWith("#/messages");

      const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

      if (isProtectedRoute && !token) {
        setAdminAccess("not-admin");
        window.location.hash = "#/login";
        return;
      }

      if (currentHash === "#/admin") {
        // Never render the admin page before the server verifies access.
        setRoute(currentHash);
        setAdminAccess("checking");
        window.scrollTo(0, 0);

        try {
          const response = await fetch(apiUrl("/api/profile/me"), {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Cache-Control": "no-cache",
            },
            cache: "no-store",
          });

          if (checkId !== adminCheckId) return;

          if (response.status === 401) {
            setAdminAccess("not-admin");
            window.location.hash = "#/login";
            return;
          }

          if (!response.ok) {
            setAdminAccess("not-admin");
            window.location.hash = "#/home";
            return;
          }

          const data = await response.json();
          const isApprovedAdmin =
            data.user?.role === "admin" &&
            data.user?.isApproved === true;

          if (!isApprovedAdmin) {
            setAdminAccess("not-admin");
            window.location.hash = "#/home";
            return;
          }

          setAdminAccess("allowed");
        } catch (error) {
          if (checkId !== adminCheckId) return;

          console.error("Could not verify administrator access:", error);
          setAdminAccess("not-admin");
          window.location.hash = "#/home";
        }

        return;
      }

      setAdminAccess("not-admin");
      setRoute(currentHash);
      window.scrollTo(0, 0);
    };

    window.addEventListener("hashchange", onChange);
    onChange();

    return () => {
      adminCheckId++;
      window.removeEventListener("hashchange", onChange);
    };
  }, []);

  // Record anonymous daily visitors. The backend excludes administrator accounts.
  useEffect(() => {
    const recordVisit = async () => {
      try {
        const storageKey = "adnu_trade_visitor_id";
        let visitorId = localStorage.getItem(storageKey);

        if (!visitorId) {
          visitorId = window.crypto?.randomUUID?.();

          if (!visitorId) return;

          localStorage.setItem(storageKey, visitorId);
        }

        const token =
          localStorage.getItem("token") ||
          sessionStorage.getItem("token");

        const headers = {
          "Content-Type": "application/json",
        };

        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        await fetch(apiUrl("/api/visitors"), {
          method: "POST",
          headers,
          body: JSON.stringify({ visitorId }),
          keepalive: true,
        });
      } catch {
        // Visitor analytics must never interrupt normal app usage.
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        recordVisit();
      }
    };

    recordVisit();

    window.addEventListener("focus", recordVisit);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("focus", recordVisit);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);
  if (route === "#/login") {
    return <LoginPage />;
  }

  if (route === "#/register") {
    return (
      <RegisterPage
        onSwitchToLogin={() => {
          window.location.hash = "#/login";
        }}
      />
    );
  }

  if (
    route === "#/home" ||
    route === "#/listings" ||
    route === "#/transactions"
  ) {
    return <HomePage />;
  }

  if (route === "#/cart" || route === "#/saved") return <CartPage />;
  if (route === "#/transaction") return <TransactionPage />;
  if (route.startsWith("#/messages")) return <MessagesPage />;
  if (route === "#/profile") return <ProfilePage />;
  if (route === "#/notifications") return <NotificationsPage />;

  if (route === "#/admin") {
    if (adminAccess === "checking") {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <p>Verifying administrator access...</p>
        </div>
      );
    }

    if (adminAccess === "allowed") {
      return <AdminPage />;
    }

    return <HomePage />;
  }

  // Unknown routes return visitors to the public marketplace.
  return <HomePage />;
}
