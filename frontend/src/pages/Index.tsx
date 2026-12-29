import type React from "react";
import { useEffect } from "react";
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import CodePreview from "@/components/CodePreview";
import CallToAction from "@/components/CallToAction";

const Index: React.FC = () => {
  useEffect(() => {
    document.title = "CompileX - Your All-in-One Coding Platform";

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("animate-fadeIn");
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll(".feature-card").forEach((card) => {
      observer.observe(card);
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <main className="bg-compilex-dark text-white">
      <Hero />
      <Features />
      <CodePreview />
      <CallToAction />
    </main>
  );
};

export default Index;
