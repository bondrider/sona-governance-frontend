import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const data = [
  { name: 'Jan', mrr: 4000 },
  { name: 'Feb', mrr: 3000 },
  { name: 'Mar', mrr: 2000 },
  { name: 'Apr', mrr: 2780 },
  { name: 'May', mrr: 1890 },
  { name: 'Jun', mrr: 2390 },
  { name: 'Jul', mrr: 3490 },
];

export function RevenueChart() {
  return (
    <Card className="border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] h-full">
      <CardHeader>
        <CardTitle className="uppercase font-black">Revenue Trend (MRR)</CardTitle>
      </CardHeader>
      <CardContent className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{
              top: 5,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip 
              contentStyle={{ border: '2px solid black', borderRadius: '0px', boxShadow: '4px 4px 0px 0px rgba(0,0,0,1)' }}
            />
            <Line type="monotone" dataKey="mrr" stroke="#16a34a" strokeWidth={3} activeDot={{ r: 8 }} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
