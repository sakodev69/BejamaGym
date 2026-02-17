import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth-context";
import Layout from "@/components/layout";
import AuthPage from "@/pages/auth";
import MemberDashboard from "@/pages/dashboard";
import AdminDashboard from "@/pages/admin";
import WorkoutsPage from "@/pages/workouts";
import LeaderboardPage from "@/pages/leaderboard";
import RecordsPage from "@/pages/records";
import ProgressPage from "@/pages/progress";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={AuthPage} />
        <Route path="/dashboard" component={MemberDashboard} />
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/workouts" component={WorkoutsPage} />
        <Route path="/leaderboard" component={LeaderboardPage} />
        <Route path="/records" component={RecordsPage} />
        <Route path="/progress" component={ProgressPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
