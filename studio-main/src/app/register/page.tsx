
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VendaVisualLogo } from '@/components/VendaVisualLogo';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, CheckCircle } from 'lucide-react';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClientComponentClient();

  const handleSignUp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
        // emailRedirectTo: `${location.origin}/auth/callback`, // Optional: if you have email confirmation enabled
      },
    });

    if (error) {
      setError(error.message);
    } else {
      // Supabase might send a confirmation email.
      // The user object might be null until the email is confirmed.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
         setSuccess("Conta criada! Verifique seu e-mail para confirmar seu cadastro.");
      } else {
         setSuccess("Conta criada com sucesso! Redirecionando para o login...");
      }
      
      // Redirect to login after a short delay to allow user to read the message
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    }
    setLoading(false);
  };
  
  const handleSignInWithGoogle = async () => {
    setLoading(true);
    setError(null);
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${location.origin}/auth/callback`,
      },
    });
    setLoading(false);
  };


  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center">
            <VendaVisualLogo className="h-10 w-10 text-primary" />
          </div>
          <CardTitle className="text-2xl">Crie sua conta</CardTitle>
          <CardDescription>
            Insira seus dados para começar a usar o VendaVisual.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Erro no Cadastro</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {success && (
             <Alert variant="default" className="mb-4 border-emerald-500/50 text-emerald-900 dark:text-emerald-200 [&>svg]:text-emerald-500">
                <CheckCircle className="h-4 w-4" />
                <AlertTitle>Sucesso!</AlertTitle>
                <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}
          <form onSubmit={handleSignUp} className="grid gap-4" noValidate>
            <div className="grid gap-2">
              <Label htmlFor="full-name">Nome completo</Label>
              <Input 
                id="full-name" 
                placeholder="Seu nome" 
                required 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={!!success}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="nome@exemplo.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!!success}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Senha</Label>
              <Input 
                id="password" 
                type="password" 
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={!!success}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="terms" required disabled={!!success} />
              <Label htmlFor="terms" className="text-sm font-normal">
                Eu aceito os{" "}
                <Link href="#" className="underline">termos e condições</Link>
              </Label>
            </div>
            <Button type="submit" className="w-full" disabled={loading || !!success}>
              {loading ? 'Criando conta...' : 'Criar conta'}
            </Button>
            <Button variant="outline" className="w-full" onClick={handleSignInWithGoogle} disabled={loading || !!success}>
              Cadastrar com Google
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            Já tem uma conta?{" "}
            <Link href="/login" className="underline">
              Entrar
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
