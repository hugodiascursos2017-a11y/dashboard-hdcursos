
'use client';

import { useState, useEffect, lazy, Suspense } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Home, Settings, User, Package, TrendingUp, Target, ChevronDown, Loader2 } from 'lucide-react';
import { VendaVisualLogo } from '@/components/VendaVisualLogo';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

// Lazy load componentes pesados
const UserNav = lazy(() => import('@/components/UserNav').then(mod => ({ default: mod.UserNav })));
const ThemeToggle = lazy(() => import('@/components/ThemeToggle').then(mod => ({ default: mod.ThemeToggle })));
import { cn } from '@/lib/utils';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isMobileMetasOpen, setIsMobileMetasOpen] = useState(false);
  const [isMetasPopoverOpen, setIsMetasPopoverOpen] = useState(false);
  
  useEffect(() => {
    const storedState = localStorage.getItem('metasMenuOpen');
    if (storedState) {
      setIsMobileMetasOpen(JSON.parse(storedState));
    }
  }, []);

  const toggleMobileMetas = () => {
    const newState = !isMobileMetasOpen;
    setIsMobileMetasOpen(newState);
    localStorage.setItem('metasMenuOpen', JSON.stringify(newState));
  };

  const isActive = (path: string) => pathname === path;
  const isMetasActive = pathname.startsWith('/metas');

  return (
    <div className="grid h-screen w-full pl-[56px]">
      <aside className="fixed inset-y-0 left-0 z-20 flex h-full flex-col border-r">
        <div className="border-b p-2">
            <Button variant="outline" size="icon" aria-label="Home" asChild>
                <Link href="/dashboard">
                    <VendaVisualLogo className="size-5 fill-foreground" />
                </Link>
            </Button>
        </div>
        <nav className="grid gap-1 p-2">
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className={cn("rounded-lg", isActive('/dashboard') && 'bg-muted')} aria-label="Dashboard" asChild>
                           <Link href="/dashboard"><Home className="size-5" /></Link>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right" sideOffset={5}>Dashboard</TooltipContent>
                </Tooltip>
                 <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="rounded-lg" aria-label="Cursos" asChild>
                           <Link href="#"><Package className="size-5" /></Link>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right" sideOffset={5}>Cursos</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="rounded-lg" aria-label="Análises" asChild>
                           <Link href="#"><TrendingUp className="size-5" /></Link>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right" sideOffset={5}>Análises</TooltipContent>
                </Tooltip>
                
                <Popover open={isMetasPopoverOpen} onOpenChange={setIsMetasPopoverOpen}>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <PopoverTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className={cn('rounded-lg', isMetasActive && 'bg-muted')}
                                  aria-label="Metas"
                                >
                                  <Target className="size-5" />
                                </Button>
                            </PopoverTrigger>
                        </TooltipTrigger>
                        <TooltipContent side="right" sideOffset={5}>Metas</TooltipContent>
                    </Tooltip>
                    <PopoverContent side="right" align="start" sideOffset={5} className="w-48 p-2">
                        <nav className="grid gap-1 text-sm">
                            <Link href="/metas/definir" onClick={() => setIsMetasPopoverOpen(false)} className={cn('block rounded-md px-3 py-2 hover:bg-muted', isActive('/metas/definir') && 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground')}>
                              Definir Metas
                            </Link>
                            <Link href="/metas/progresso" onClick={() => setIsMetasPopoverOpen(false)} className={cn('block rounded-md px-3 py-2 hover:bg-muted', isActive('/metas/progresso') && 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground')}>
                              Progresso
                            </Link>
                            <Link href="/metas/comparativo" onClick={() => setIsMetasPopoverOpen(false)} className={cn('block rounded-md px-3 py-2 hover:bg-muted', isActive('/metas/comparativo') && 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground')}>
                              Comparativo
                            </Link>
                            <Link href="/metas/projecoes" onClick={() => setIsMetasPopoverOpen(false)} className={cn('block rounded-md px-3 py-2 hover:bg-muted', isActive('/metas/projecoes') && 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground')}>
                              Projeções
                            </Link>
                        </nav>
                    </PopoverContent>
                </Popover>

            </TooltipProvider>
        </nav>
        <nav className="mt-auto grid gap-1 p-2">
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className={cn("rounded-lg", isActive('/profile') && 'bg-muted')} aria-label="Perfil" asChild>
                            <Link href="/profile"><User className="size-5" /></Link>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right" sideOffset={5}>Perfil</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className={cn("rounded-lg", isActive('/settings') && 'bg-muted')} aria-label="Configurações" asChild>
                           <Link href="/settings"><Settings className="size-5" /></Link>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right" sideOffset={5}>Configurações</TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </nav>
      </aside>
      <div className="flex flex-col">
          <header className="sticky top-0 z-10 flex h-[57px] items-center gap-1 border-b bg-background px-4">
              <Sheet>
                  <SheetTrigger asChild>
                      <Button variant="ghost" size="icon" className="sm:hidden">
                          <VendaVisualLogo className="size-5" />
                          <span className="sr-only">Toggle Menu</span>
                      </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="sm:max-w-xs">
                      <nav className="grid gap-6 text-lg font-medium">
                          <Link href="/dashboard" className="group flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:text-base">
                              <VendaVisualLogo className="h-5 w-5 transition-all group-hover:scale-110" />
                              <span className="sr-only">VendaVisual</span>
                          </Link>
                          <Link href="/dashboard" className={cn("flex items-center gap-4 px-2.5", isActive('/dashboard') ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                              <Home className="h-5 w-5" />
                              Dashboard
                          </Link>
                          <Link href="#" className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground">
                              <Package className="h-5 w-5" />
                              Cursos
                          </Link>
                           <Link href="#" className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground">
                              <TrendingUp className="h-5 w-5" />
                              Análises
                          </Link>
                          <Collapsible open={isMobileMetasOpen} onOpenChange={toggleMobileMetas}>
                            <CollapsibleTrigger className={cn("flex items-center gap-4 px-2.5 w-full", isMetasActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                                <Target className="h-5 w-5" />
                                Metas
                                <ChevronDown className={cn("ml-auto h-5 w-5 transition-transform", isMobileMetasOpen && "rotate-180")} />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="grid gap-2 pl-11 text-base mt-2">
                                <Link href="/metas/definir" className={cn("block px-2.5", isActive('/metas/definir') ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground')}>Definir Metas</Link>
                                <Link href="/metas/progresso" className={cn("block px-2.5", isActive('/metas/progresso') ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground')}>Progresso</Link>
                                <Link href="/metas/comparativo" className={cn("block px-2.5", isActive('/metas/comparativo') ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground')}>Comparativo</Link>
                                <Link href="/metas/projecoes" className={cn("block px-2.5", isActive('/metas/projecoes') ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground')}>Projeções</Link>
                            </CollapsibleContent>
                          </Collapsible>
                          <Link href="/profile" className={cn("flex items-center gap-4 px-2.5", isActive('/profile') ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                              <User className="h-5 w-5" />
                              Perfil
                          </Link>
                          <Link href="/settings" className={cn("flex items-center gap-4 px-2.5", isActive('/settings') ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                              <Settings className="h-5 w-5" />
                              Configurações
                          </Link>
                      </nav>
                  </SheetContent>
              </Sheet>
              <h1 className="flex-1 text-xl font-semibold">Dashboard</h1>
              <div className="flex items-center gap-2 ml-auto">
                  <Suspense fallback={<div className="w-9 h-9 rounded-md bg-muted animate-pulse" />}>
                    <ThemeToggle />
                  </Suspense>
                  <Suspense fallback={<div className="w-9 h-9 rounded-full bg-muted animate-pulse" />}>
                    <UserNav />
                  </Suspense>
              </div>
          </header>
          <main className="flex-1 overflow-auto p-4 sm:p-6">
            {children}
          </main>
      </div>
    </div>
  );
}
