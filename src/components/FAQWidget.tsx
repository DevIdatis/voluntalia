import React, { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useAuth } from '@/contexts/AuthContext';
import { ROLES } from '@/config/permissions';
import { t } from '@/i18n';

const FAQWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();

  const faqs = [
    {
      id: "activities",
      roles: [ROLES.COORDINATOR],
      question: t("How do I create a new activity?"),
      answer: t("Navigate to the Activities page from the main menu, then click the 'Add Activity' button. Fill in the name, date and description. To assign volunteers, open the Volunteers page and use the 'Activities' button on their card.")
    },
    {
      id: "volunteers",
      roles: [ROLES.COORDINATOR],
      question: t("How do I add volunteers to the system?"),
      answer: t("Go to the Volunteers page and click 'Add Volunteer'. Enter the volunteer's personal information, contact details, and any relevant skills or preferences. Save to add them to your volunteer database.")
    },
    {
      id: "hours",
      roles: [ROLES.COORDINATOR, ROLES.VOLUNTEER],
      question: t("How do I track volunteer hours?"),
      answer: t("Visit the Hours page to view and manage volunteer time tracking. Each person logs their own hours, up to 40 per week and not for future weeks, and coordinators approve or reject them from the volunteer's profile.")
    },
    {
      id: "projects",
      roles: [ROLES.COORDINATOR, ROLES.VOLUNTEER],
      question: t("How do projects work?"),
      answer: t("A project groups activities and people. Coordinators create them and choose a person in charge, who can edit the project, its participants and its activities. Volunteers see the projects they take part in.")
    },
    {
      id: "notifications",
      roles: [ROLES.COORDINATOR],
      question: t("How do I send notifications?"),
      answer: t("Go to the Notifications page where you can create new notifications. Choose whether to send to everyone or specific volunteers, write your message, and click send. They also arrive by email to those who have it turned on.")
    },
    {
      id: "resources",
      roles: [ROLES.COORDINATOR],
      question: t("How do I upload and manage resources?"),
      answer: t("Access the Resources page to upload files, documents, and materials that volunteers can access. Click 'Upload Resource' and select your files to share with your team.")
    },
    {
      id: "read-notifications",
      roles: [ROLES.VOLUNTEER, ROLES.LEGAL],
      question: t("Where do I see messages from my coordinators?"),
      answer: t("Open the Notifications page. Unread messages are highlighted; use 'Mark as read' once you have seen them. You can choose in Settings whether they also arrive by email.")
    },
    {
      id: "read-resources",
      roles: [ROLES.VOLUNTEER, ROLES.LEGAL],
      question: t("Where do I find training materials and documents?"),
      answer: t("Open the Resources page. You can search by title, description or tag, filter by category, and download any file.")
    },
    {
      id: "restricted-resources",
      roles: [ROLES.COORDINATOR, ROLES.LEGAL],
      question: t("Who can see restricted documents?"),
      answer: t("Only coordinators and legal. Everything legal uploads is restricted; coordinators choose it when uploading and can change it later with the padlock on each resource.")
    },
    {
      id: "theme",
      question: t("How do I change the theme or the language?"),
      answer: t("Go to Settings > Appearance to choose the theme, the language and the date format. They apply to the whole application.")
    },
    {
      id: "profile",
      question: t("How do I update my profile?"),
      answer: t("Click 'Profile' in the navigation. Here you can update your personal information, contact details and skills.")
    }
  ].filter((faq) => !faq.roles || faq.roles.some((role) => role === user?.role));

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button
            size="lg"
            className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all duration-200"
            aria-label={t("Open FAQ")}
          >
            <HelpCircle className="h-6 w-6" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5" />
              {t("Frequently Asked Questions")}
            </SheetTitle>
          </SheetHeader>
          <div className="mt-6">
            <p className="text-sm text-muted-foreground mb-4">
              {t("Find answers to common questions about using the volunteer management system.")}
            </p>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq) => (
                <AccordionItem key={faq.id} value={faq.id}>
                  <AccordionTrigger className="text-left">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <div className="mt-6 p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground">
                {t("Need more help? Contact support or check the documentation for detailed guides.")}
              </p>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default FAQWidget;