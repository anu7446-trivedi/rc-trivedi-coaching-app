import React from "react";
import { Redirect, Stack } from "expo-router";
import { useAuth } from "../lib/auth";
import Login from "./login";
import { Loading } from "../components/ui";

// Pehle sirf login dikhe; login ke baad hi courses wala home khule.
export default function Index() {
  const { user, isAdmin, student, loading } = useAuth();
  if (loading) return <Loading />;
  if (user && isAdmin) return <Redirect href="/admin" />;
  if (user && !student) return <Redirect href="/register" />;
  if (user && student) return <Redirect href="/student" />;
  return (
    <>
      <Stack.Screen options={{ title: "RC Trivedi Coaching" }} />
      <Login welcome />
    </>
  );
}
