import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export function ActivityHeatmap() {
  // Generate mock data for the last 365 days
  const days = Array.from({ length: 365 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (364 - i));
    return {
      date: date.toISOString().split('T')[0],
      count: Math.floor(Math.random() * 5), // 0-4 activity level
    };
  });

  const getColor = (count: number) => {
    if (count === 0) return "bg-zinc-100 dark:bg-zinc-800";
    if (count === 1) return "bg-green-200 dark:bg-green-900";
    if (count === 2) return "bg-green-400 dark:bg-green-700";
    if (count === 3) return "bg-green-600 dark:bg-green-500";
    return "bg-green-800 dark:bg-green-300";
  };

  return (
    <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
      <CardHeader className="border-b-2 border-black bg-secondary/50">
        <CardTitle className="uppercase text-sm font-mono">Contribution Activity</CardTitle>
      </CardHeader>
      <CardContent className="p-4 overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {/* We'll just render a simple grid for now, grouped by weeks would be better but complex */}
          <div className="grid grid-rows-7 grid-flow-col gap-1">
            {days.map((day) => (
              <TooltipProvider key={day.date}>
                <Tooltip>
                  <TooltipTrigger>
                    <div 
                      className={`w-3 h-3 ${getColor(day.count)} rounded-sm hover:ring-1 ring-black transition-all`}
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs font-mono">
                      {day.count} actions on {day.date}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 mt-4 text-xs font-mono text-muted-foreground">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 bg-zinc-100 dark:bg-zinc-800 rounded-sm" />
            <div className="w-3 h-3 bg-green-200 dark:bg-green-900 rounded-sm" />
            <div className="w-3 h-3 bg-green-400 dark:bg-green-700 rounded-sm" />
            <div className="w-3 h-3 bg-green-600 dark:bg-green-500 rounded-sm" />
            <div className="w-3 h-3 bg-green-800 dark:bg-green-300 rounded-sm" />
          </div>
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  );
}
