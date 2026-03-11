import { ProfileSectionManager } from '@/components/admin/ProfileSectionManager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Eye } from 'lucide-react';

export default function AdminAbout() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">About Page Management</h2>
          <p className="text-muted-foreground">Add, edit, and remove each section separately</p>
        </div>
        <Button variant="outline" asChild>
          <a href="/about" target="_blank" rel="noopener noreferrer">
            <Eye className="h-4 w-4 mr-2" />
            View Live Page
          </a>
        </Button>
      </div>

      <Tabs defaultValue="experience" className="w-full">
        <TabsList className="grid grid-cols-5 w-full">
          <TabsTrigger value="experience">Experience</TabsTrigger>
          <TabsTrigger value="awards">Awards</TabsTrigger>
          <TabsTrigger value="research">Research</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="interests">Interests</TabsTrigger>
        </TabsList>

        <TabsContent value="experience" className="mt-6">
          <ProfileSectionManager
            table="profile_experiences"
            title="Professional Experience"
            queryKey="admin-profile-experiences"
            fields={[
              { name: 'title', label: 'Job Title', type: 'text', placeholder: 'e.g. Research Assistant' },
              { name: 'organization', label: 'Organization', type: 'text', placeholder: 'e.g. BRAC University' },
              { name: 'period', label: 'Period', type: 'text', placeholder: 'e.g. July 2025 - Present' },
              { name: 'description', label: 'Short Description', type: 'textarea', placeholder: 'Brief description for About page' },
              { name: 'responsibilities', label: 'Responsibilities (one per line)', type: 'array', placeholder: 'Conducting research...\nWorking with tools...' },
              { name: 'is_current', label: 'Currently Working', type: 'switch', defaultValue: false },
              { name: 'show_on_about', label: 'Show on About Page', type: 'switch', defaultValue: true },
              { name: 'show_on_cv', label: 'Show on CV Page', type: 'switch', defaultValue: true },
              { name: 'order_index', label: 'Order (lower = first)', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>

        <TabsContent value="awards" className="mt-6">
          <ProfileSectionManager
            table="profile_awards"
            title="Awards & Achievements"
            queryKey="admin-profile-awards"
            fields={[
              { name: 'title', label: 'Award Title', type: 'text', placeholder: "e.g. Dean's List Honors" },
              { name: 'organization', label: 'Organization', type: 'text', placeholder: 'e.g. AIUB' },
              { name: 'description', label: 'Description', type: 'textarea', placeholder: 'What the award was for' },
              { name: 'year', label: 'Year', type: 'text', placeholder: '2023' },
              { name: 'order_index', label: 'Order', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>

        <TabsContent value="research" className="mt-6">
          <ProfileSectionManager
            table="profile_research_areas"
            title="Research Areas"
            queryKey="admin-profile-research-areas"
            fields={[
              { name: 'title', label: 'Area Title', type: 'text', placeholder: 'e.g. Power Systems' },
              { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Detailed description of the research area' },
              { name: 'icon', label: 'Icon (lucide name)', type: 'text', placeholder: 'zap, brain, cpu, book-open', defaultValue: 'zap' },
              { name: 'order_index', label: 'Order', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>

        <TabsContent value="skills" className="mt-6">
          <ProfileSectionManager
            table="profile_skills"
            title="Skills & Expertise"
            queryKey="admin-profile-skills"
            fields={[
              { name: 'name', label: 'Skill Name', type: 'text', placeholder: 'e.g. Python' },
              { name: 'category', label: 'Category', type: 'text', placeholder: 'e.g. Programming & AI/ML' },
              { name: 'proficiency_level', label: 'Proficiency Level (%)', type: 'number', defaultValue: 80 },
              { name: 'show_on_about', label: 'Show on About Page', type: 'switch', defaultValue: true },
              { name: 'show_on_cv', label: 'Show on CV Page', type: 'switch', defaultValue: true },
              { name: 'order_index', label: 'Order', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>

        <TabsContent value="interests" className="mt-6">
          <ProfileSectionManager
            table="profile_research_interests"
            title="Focus Areas / Research Interests"
            queryKey="admin-profile-research-interests"
            fields={[
              { name: 'name', label: 'Interest', type: 'text', placeholder: 'e.g. Power System Analysis & Optimization' },
              { name: 'order_index', label: 'Order', type: 'number', defaultValue: 0 },
            ]}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
