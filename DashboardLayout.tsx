        <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full text-center">
          {/* Cross / Plus symbol */}
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="absolute w-full h-3 bg-foreground rounded-sm" />
            <div className="absolute w-3 h-full bg-foreground rounded-sm" />
          </div>
          <div>
            <h1 className="font-serif text-4xl font-bold text-foreground mb-3">
              MediCore HMS
            </h1>
            <div className="w-16 h-px bg-border mx-auto mb-4" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              Hospital Management System — Secure access required. Please sign in with your institutional credentials to continue.
            </p>
          </div>
          <Button
            onClick={() => { window.location.href = getLoginUrl(); }}
            size="lg"
            className="w-full font-medium tracking-wide"
          >
            Sign In to Continue
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}>
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: {
  children: React.ReactNode;
  setSidebarWidth: (w: number) => void;
}) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const isAdmin = user?.role === "admin";

  const visibleItems = menuItems.filter(item => !item.adminOnly || isAdmin);
  const activeItem = visibleItems.find(item => {
    if (item.path === "/") return location === "/";
    return location.startsWith(item.path);
  });

  useEffect(() => {
    if (isCollapsed) setIsResizing(false);
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const left = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - left;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => setIsResizing(false);
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar collapsible="icon" className="border-r-0" disableTransition={isResizing}>
          {/* Sidebar Header */}
          <SidebarHeader className="h-16 justify-center border-b border-sidebar-border">
            <div className="flex items-center gap-3 px-2 w-full">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-sidebar-accent rounded transition-colors focus:outline-none shrink-0"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-sidebar-foreground/60" />
              </button>
              {!isCollapsed && (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative w-6 h-6 flex items-center justify-center shrink-0">
                    <div className="absolute w-full h-1.5 bg-sidebar-primary rounded-sm" />
                    <div className="absolute w-1.5 h-full bg-sidebar-primary rounded-sm" />
                  </div>
                  <span className="font-serif text-sidebar-primary font-bold text-lg truncate tracking-tight">
                    MediCore
                  </span>
                </div>
              )}
            </div>
          </SidebarHeader>

          {/* Navigation */}
          <SidebarContent className="gap-0 py-4">
            {!isCollapsed && (
              <p className="px-4 pb-2 text-[10px] font-medium tracking-[0.15em] uppercase text-sidebar-foreground/40">
                Navigation
              </p>
            )}
            <SidebarMenu className="px-2">