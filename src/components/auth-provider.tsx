import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
const AuthContext = createContext<{ user:User|null; ready:boolean }>({user:null,ready:false});
export function AuthProvider({children}:{children:ReactNode}) {
 const [user,setUser] = useState<User|null>(null); const [ready,setReady] = useState(false);
 const queryClient=useQueryClient(); const router=useRouter();
 useEffect(()=> {
  let alive=true;
  const read=()=>supabase.auth.getUser().then(({data})=>{if(alive){setUser(data.user);setReady(true)}}).catch(()=>{if(alive){setUser(null);setReady(true)}});
  const {data:{subscription}}=supabase.auth.onAuthStateChange(event=> {
   if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))return;
   if(event==='SIGNED_OUT'){setUser(null);setReady(true);queryClient.removeQueries({queryKey:['calendar']});}
   else {void read();void queryClient.invalidateQueries({queryKey:['calendar']});}
   void router.invalidate();
  });
  void read(); return()=>{alive=false;subscription.unsubscribe()};
 },[queryClient,router]);
 return <AuthContext.Provider value={{user,ready}}>{children}</AuthContext.Provider>;
}
export const useAccount=()=>useContext(AuthContext);
