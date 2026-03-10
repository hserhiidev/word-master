"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (data) {
    redirect("/table");
  } else {
    redirect("/auth/login");
  }
  return <div />;
}
