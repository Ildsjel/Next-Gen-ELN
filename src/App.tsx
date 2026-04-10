import React, { useState, useEffect, useRef } from 'react';
import { 
  Activity, 
  Beaker, 
  ClipboardList, 
  FileText, 
  History, 
  Microscope, 
  Settings, 
  ShieldCheck, 
  AlertTriangle,
  Play,
  CheckCircle2,
  Loader2,
  Cpu
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { format } from 'date-fns';
import { toast } from 'sonner';

import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from './components/ui/card';
import { Textarea } from './components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { ScrollArea } from './components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './components/ui/table';
import { Separator } from './components/ui/separator';

import { generateProtocol, detectDeviations } from './services/geminiService';
import { AuditLogEntry, SensorData } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState('design');
  const [experimentDescription, setExperimentDescription] = useState('I want to perform a standard HPLC analysis of the paracetamol batch #4920. We need to check for impurities according to the USP monograph. Use the Agilent 1260 Infinity II system.');
  const [isGenerating, setIsGenerating] = useState(false);
  const [protocol, setProtocol] = useState('');
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: '1',
      timestamp: new Date().toISOString(),
      action: 'System Initialization',
      user: 'System',
      details: 'SciOS booted successfully. GxP compliance modules active.',
    }
  ]);
  
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [sensorData, setSensorData] = useState<SensorData[]>([]);
  const [deviations, setDeviations] = useState<any[]>([]);
  const monitoringInterval = useRef<NodeJS.Timeout | null>(null);

  const addAuditLog = (action: string, details: string, aiModel?: string, prompt?: string) => {
    const newLog: AuditLogEntry = {
      id: Math.random().toString(36).substring(7),
      timestamp: new Date().toISOString(),
      action,
      user: 'Dr. Sarah Chen (Current User)',
      details,
      aiModel,
      prompt
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const handleGenerateProtocol = async () => {
    if (!experimentDescription.trim()) return;
    
    setIsGenerating(true);
    addAuditLog(
      'AI Protocol Generation Requested', 
      'User requested protocol generation from natural language description.',
      'gemini-3-flash-preview',
      experimentDescription
    );

    try {
      const generatedText = await generateProtocol(experimentDescription);
      setProtocol(generatedText);
      addAuditLog(
        'AI Protocol Generated', 
        'Protocol successfully generated and linked to draft experiment.',
        'gemini-3-flash-preview'
      );
      setActiveTab('protocol');
      toast.success('Protocol generated successfully');
    } catch (error) {
      console.error('Failed to generate protocol', error);
      addAuditLog('AI Protocol Generation Failed', 'An error occurred during generation.');
      toast.error('Failed to generate protocol. See console for details.');
    } finally {
      setIsGenerating(false);
    }
  };

  const startMonitoring = () => {
    setIsMonitoring(true);
    addAuditLog('Experiment Execution Started', 'IoT sensors connected. Real-time monitoring active.');
    
    // Simulate incoming sensor data
    let step = 0;
    monitoringInterval.current = setInterval(async () => {
      step++;
      
      // Generate some mock sensor data
      const newSensorData: SensorData[] = [
        {
          id: `temp-${step}`,
          timestamp: new Date().toISOString(),
          parameter: 'Column Temperature',
          value: 25.0 + (Math.random() * 0.5 - 0.25) + (step > 5 ? 2.5 : 0), // Introduce a spike after step 5
          unit: '°C',
          status: step > 5 ? 'deviation' : 'normal'
        },
        {
          id: `press-${step}`,
          timestamp: new Date().toISOString(),
          parameter: 'Pump Pressure',
          value: 120 + (Math.random() * 5 - 2.5),
          unit: 'bar',
          status: 'normal'
        }
      ];
      
      setSensorData(prev => [...newSensorData, ...prev].slice(0, 20)); // Keep last 20 readings

      // Every few steps, run AI deviation detection
      if (step % 3 === 0 && protocol) {
        const detectionResult = await detectDeviations(newSensorData, protocol);
        if (detectionResult && detectionResult.deviations && detectionResult.deviations.length > 0) {
          setDeviations(prev => {
            const newDevs = [...detectionResult.deviations, ...prev];
            return newDevs.slice(0, 5); // Keep latest 5
          });
          
          addAuditLog(
            'AI Deviation Detected', 
            `Detected ${detectionResult.deviations.length} potential deviations.`,
            'gemini-3-flash-preview',
            JSON.stringify(newSensorData)
          );
        }
      }
      
    }, 3000);
  };

  const stopMonitoring = () => {
    setIsMonitoring(false);
    if (monitoringInterval.current) {
      clearInterval(monitoringInterval.current);
    }
    addAuditLog('Experiment Execution Paused', 'Monitoring stopped by user.');
  };

  useEffect(() => {
    return () => {
      if (monitoringInterval.current) {
        clearInterval(monitoringInterval.current);
      }
    };
  }, []);

  return (
    <div className="flex h-screen bg-[#f5f5f5] text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-[#1a1a1a] text-slate-300 flex flex-col">
        <div className="p-6 flex items-center gap-3 text-white">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight">SciOS</h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-500">Platform 2031</p>
          </div>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 mt-4">
          <SidebarItem icon={<Beaker />} label="Experiments" active />
          <SidebarItem icon={<ClipboardList />} label="Batch Records" />
          <SidebarItem icon={<Microscope />} label="Instruments" />
          <SidebarItem icon={<ShieldCheck />} label="Compliance" />
          <SidebarItem icon={<History />} label="Audit Trails" />
        </nav>
        
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-white font-medium">
              SC
            </div>
            <div>
              <p className="text-sm font-medium text-white">Dr. Sarah Chen</p>
              <p className="text-xs text-slate-500">Lead Scientist</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b px-8 flex items-center justify-between shrink-0">
          <h2 className="text-lg font-semibold">Experiment Workspace</h2>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 flex gap-1.5 items-center py-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              GxP Validated
            </Badge>
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 flex gap-1.5 items-center py-1">
              <Cpu className="w-3.5 h-3.5" />
              AI Active
            </Badge>
          </div>
        </header>

        {/* Workspace */}
        <div className="flex-1 overflow-auto p-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="w-fit mb-6">
              <TabsTrigger value="design">1. Design (NLP)</TabsTrigger>
              <TabsTrigger value="protocol" disabled={!protocol}>2. Protocol & Execution</TabsTrigger>
              <TabsTrigger value="audit">3. True Data Fabric & Audit</TabsTrigger>
            </TabsList>

            <TabsContent value="design" className="flex-1 m-0">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
                <Card className="flex flex-col shadow-sm border-slate-200">
                  <CardHeader>
                    <CardTitle className="text-xl">Describe Experiment</CardTitle>
                    <CardDescription>
                      Describe your intent in natural language. SciOS will generate a GxP-compliant protocol, reserve instruments, and check inventory.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col">
                    <Textarea 
                      className="flex-1 resize-none text-base p-4 bg-slate-50 focus-visible:ring-blue-500"
                      placeholder="E.g., I want to run a stability test on..."
                      value={experimentDescription}
                      onChange={(e) => setExperimentDescription(e.target.value)}
                    />
                  </CardContent>
                  <CardFooter className="bg-slate-50 border-t p-4 flex justify-between items-center">
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      All prompts are logged to the 21 CFR Part 11 Audit Trail.
                    </p>
                    <Button onClick={handleGenerateProtocol} disabled={isGenerating || !experimentDescription.trim()} className="bg-blue-600 hover:bg-blue-700">
                      {isGenerating ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
                      ) : (
                        <><Cpu className="w-4 h-4 mr-2" /> Generate Protocol</>
                      )}
                    </Button>
                  </CardFooter>
                </Card>

                <div className="flex flex-col gap-6">
                  <Card className="shadow-sm border-slate-200 bg-slate-50">
                    <CardHeader>
                      <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">Paradigm Shift</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-slate-700 space-y-4">
                      <p>
                        <strong>From document-centric to data-centric:</strong> You no longer "write a notebook entry". You state your intent, and the system generates the necessary artifacts.
                      </p>
                      <p>
                        <strong>Native AI with GxP Audit Trail:</strong> This isn't just ChatGPT bolted on. Every AI recommendation is traceable, the model version is recorded, and the prompt is logged.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="protocol" className="flex-1 m-0">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-full">
                {/* Protocol View */}
                <Card className="lg:col-span-2 flex flex-col shadow-sm border-slate-200 overflow-hidden">
                  <CardHeader className="border-b bg-slate-50 py-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <CardTitle className="text-lg">Generated Protocol</CardTitle>
                        <CardDescription>Auto-referenced against SOPs</CardDescription>
                      </div>
                      {!isMonitoring ? (
                        <Button onClick={startMonitoring} className="bg-green-600 hover:bg-green-700">
                          <Play className="w-4 h-4 mr-2" /> Start Execution
                        </Button>
                      ) : (
                        <Button onClick={stopMonitoring} variant="destructive">
                          Stop Execution
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <ScrollArea className="flex-1 p-6 bg-white">
                    <div className="prose prose-sm max-w-none prose-headings:text-slate-800 prose-a:text-blue-600">
                      <ReactMarkdown>{protocol}</ReactMarkdown>
                    </div>
                  </ScrollArea>
                </Card>

                {/* Live Monitoring */}
                <div className="flex flex-col gap-6 h-full">
                  <Card className="flex-1 shadow-sm border-slate-200 flex flex-col overflow-hidden">
                    <CardHeader className="py-4 border-b bg-slate-50">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Activity className="w-4 h-4 text-blue-600" />
                        Live Instrument Telemetry
                      </CardTitle>
                    </CardHeader>
                    <ScrollArea className="flex-1 p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Parameter</TableHead>
                            <TableHead className="text-right">Value</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sensorData.slice(0, 6).map((data, idx) => (
                            <TableRow key={idx}>
                              <TableCell className="font-medium text-xs">{data.parameter}</TableCell>
                              <TableCell className="text-right">
                                <Badge variant={data.status === 'deviation' ? 'destructive' : 'secondary'} className="font-mono">
                                  {data.value.toFixed(2)} {data.unit}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                          {sensorData.length === 0 && (
                            <TableRow>
                              <TableCell colSpan={2} className="text-center text-slate-500 py-8">
                                Waiting for execution to start...
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </Card>

                  <Card className="flex-1 shadow-sm border-slate-200 flex flex-col overflow-hidden border-l-4 border-l-amber-500">
                    <CardHeader className="py-4 border-b bg-amber-50/50">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2 text-amber-800">
                        <AlertTriangle className="w-4 h-4" />
                        AI Deviation Detection
                      </CardTitle>
                    </CardHeader>
                    <ScrollArea className="flex-1 p-4">
                      {deviations.length > 0 ? (
                        <div className="space-y-4">
                          {deviations.map((dev, idx) => (
                            <div key={idx} className="bg-red-50 border border-red-100 rounded-md p-3 text-sm">
                              <div className="font-semibold text-red-800 mb-1">{dev.parameter} Deviation</div>
                              <p className="text-red-700 text-xs mb-2">{dev.message}</p>
                              <div className="text-xs text-red-600 bg-red-100/50 p-2 rounded">
                                <strong>Root Cause Suggestion:</strong> {dev.rootCause}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
                          <CheckCircle2 className="w-8 h-8 text-green-500/50" />
                          <p className="text-sm">No deviations detected</p>
                        </div>
                      )}
                    </ScrollArea>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="audit" className="flex-1 m-0">
              <Card className="h-full flex flex-col shadow-sm border-slate-200">
                <CardHeader className="border-b bg-slate-50">
                  <CardTitle>Continuous Validation & Audit Trail</CardTitle>
                  <CardDescription>
                    Every user action, AI prompt, and system event is immutably logged.
                  </CardDescription>
                </CardHeader>
                <ScrollArea className="flex-1">
                  <Table>
                    <TableHeader className="sticky top-0 bg-white shadow-sm z-10">
                      <TableRow>
                        <TableHead className="w-[180px]">Timestamp</TableHead>
                        <TableHead className="w-[200px]">Action</TableHead>
                        <TableHead className="w-[150px]">User/System</TableHead>
                        <TableHead>Details & AI Context</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="font-mono text-xs text-slate-500">
                            {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                          </TableCell>
                          <TableCell className="font-medium text-sm">{log.action}</TableCell>
                          <TableCell className="text-sm text-slate-600">{log.user}</TableCell>
                          <TableCell className="text-sm">
                            <p className="text-slate-700">{log.details}</p>
                            {log.aiModel && (
                              <div className="mt-2 text-xs bg-slate-100 p-2 rounded border border-slate-200">
                                <span className="font-semibold text-slate-600">Model:</span> {log.aiModel}
                                {log.prompt && (
                                  <div className="mt-1">
                                    <span className="font-semibold text-slate-600">Prompt/Context:</span>
                                    <p className="text-slate-500 truncate max-w-xl" title={log.prompt}>{log.prompt}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <button 
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        active 
          ? 'bg-blue-600/10 text-blue-400' 
          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
      }`}
    >
      <div className={`[&>svg]:w-4 [&>svg]:h-4 ${active ? 'text-blue-400' : 'text-slate-400'}`}>
        {icon}
      </div>
      {label}
    </button>
  );
}
