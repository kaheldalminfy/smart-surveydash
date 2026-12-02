import ProgramComparison from "@/components/ProgramComparison";
import DashboardButton from "@/components/DashboardButton";
import { useLanguage } from "@/contexts/LanguageContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AccreditationComparison } from "@/components/comparison/AccreditationComparison";
import { accreditationLabels } from "@/lib/accreditationLabels";

const ProgramComparisonPage = () => {
  const { t, language } = useLanguage();
  const L = accreditationLabels(language);
  return (
    <div className="min-h-screen bg-gradient-subtle">
      <header className="bg-card border-b shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <DashboardButton />
            <div>
              <h1 className="text-2xl font-bold">{t('comparison.title')}</h1>
              <p className="text-sm text-muted-foreground">
                {t('comparison.subtitle')}
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="surveys">
          <TabsList className="mb-6">
            <TabsTrigger value="surveys">{L.surveys}</TabsTrigger>
            <TabsTrigger value="accreditation">{L.comparison}</TabsTrigger>
          </TabsList>
          <TabsContent value="surveys"><ProgramComparison /></TabsContent>
          <TabsContent value="accreditation"><AccreditationComparison /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default ProgramComparisonPage;
