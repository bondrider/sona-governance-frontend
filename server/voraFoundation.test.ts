/**
 * VORA Foundation Tests — Sprint S2
 * 
 * Tests for:
 * - VORA_TOPICS constant (5 topics, unique values, correct prefixes)
 * - VORA_DIMENSIONS constant (8 dimensions, correct structure)
 * - VORA_AGENT_SPEC (VoraAgentRealtime specification)
 * - UNIFIED_VORA_SERVICE_SPEC (UnifiedVoraService specification)
 * - getVoraIntegrationStatus() (3 tasks with correct structure)
 * - generateVoraArchitectureDoc() (Mermaid diagrams, sections)
 */
import { describe, it, expect } from 'vitest';
import {
  VORA_TOPICS,
  VORA_DIMENSIONS,
  VORA_AGENT_SPEC,
  UNIFIED_VORA_SERVICE_SPEC,
  getVoraIntegrationStatus,
  generateVoraArchitectureDoc,
  type VoraTopicKey,
  type VoraDimensionKey,
  type VoraRecommendationPayload,
  type VoraSelectionPayload,
  type VoraCompatibilityPayload,
  type VoraSynthesisPayload,
  type VoraFeedbackPayload,
} from './voraFoundation';

describe('VORA Foundation — Sprint S2', () => {
  // =========================================================================
  // VORA_TOPICS (S2-T3)
  // =========================================================================
  describe('VORA_TOPICS', () => {
    it('should define exactly 5 topics', () => {
      const keys = Object.keys(VORA_TOPICS);
      expect(keys).toHaveLength(5);
    });

    it('should have all required topic keys', () => {
      expect(VORA_TOPICS).toHaveProperty('RECOMMENDATION');
      expect(VORA_TOPICS).toHaveProperty('SELECTION');
      expect(VORA_TOPICS).toHaveProperty('COMPATIBILITY');
      expect(VORA_TOPICS).toHaveProperty('SYNTHESIS');
      expect(VORA_TOPICS).toHaveProperty('FEEDBACK');
    });

    it('should have all topics prefixed with "vora:"', () => {
      Object.values(VORA_TOPICS).forEach(topic => {
        expect(topic).toMatch(/^vora:/);
      });
    });

    it('should have unique topic values', () => {
      const values = Object.values(VORA_TOPICS);
      const uniqueValues = new Set(values);
      expect(uniqueValues.size).toBe(values.length);
    });

    it('should have correct topic values', () => {
      expect(VORA_TOPICS.RECOMMENDATION).toBe('vora:recommendation');
      expect(VORA_TOPICS.SELECTION).toBe('vora:selection');
      expect(VORA_TOPICS.COMPATIBILITY).toBe('vora:compatibility');
      expect(VORA_TOPICS.SYNTHESIS).toBe('vora:synthesis');
      expect(VORA_TOPICS.FEEDBACK).toBe('vora:feedback');
    });
  });

  // =========================================================================
  // VORA_DIMENSIONS (8 canonical voice dimensions)
  // =========================================================================
  describe('VORA_DIMENSIONS', () => {
    it('should define exactly 8 dimensions', () => {
      const keys = Object.keys(VORA_DIMENSIONS);
      expect(keys).toHaveLength(8);
    });

    it('should have all required dimension keys', () => {
      const expectedKeys: VoraDimensionKey[] = [
        'temperature', 'presence', 'texture', 'spectralRange',
        'compatibleGenres', 'compatibleEmotions', 'tier', 'archetype',
      ];
      expectedKeys.forEach(key => {
        expect(VORA_DIMENSIONS).toHaveProperty(key);
      });
    });

    it('should have name and description for each dimension', () => {
      Object.values(VORA_DIMENSIONS).forEach(dim => {
        expect(dim.name).toBeTruthy();
        expect(dim.description).toBeTruthy();
        expect(dim.impact).toBeTruthy();
      });
    });

    it('should have correct temperature values', () => {
      const temp = VORA_DIMENSIONS.temperature;
      expect(temp.values).toEqual(['cold', 'neutral', 'warm', 'incandescent']);
    });

    it('should have correct presence values', () => {
      const pres = VORA_DIMENSIONS.presence;
      expect(pres.values).toEqual(['intimate', 'balanced', 'expansive']);
    });

    it('should have correct texture values', () => {
      const tex = VORA_DIMENSIONS.texture;
      expect(tex.values).toEqual(['smooth', 'medium', 'granular']);
    });

    it('should have correct tier values', () => {
      const tier = VORA_DIMENSIONS.tier;
      expect(tier.values).toEqual(['free', 'premium', 'exclusive']);
    });
  });

  // =========================================================================
  // VORA_AGENT_SPEC (S2-T1)
  // =========================================================================
  describe('VORA_AGENT_SPEC', () => {
    it('should have correct agent name', () => {
      expect(VORA_AGENT_SPEC.name).toBe('VoraAgentRealtime');
    });

    it('should belong to THE_SOUL cell', () => {
      expect(VORA_AGENT_SPEC.cell).toBe('THE_SOUL');
    });

    it('should subscribe to 3 topics', () => {
      expect(VORA_AGENT_SPEC.subscribedTopics).toHaveLength(3);
      expect(VORA_AGENT_SPEC.subscribedTopics).toContain(VORA_TOPICS.RECOMMENDATION);
      expect(VORA_AGENT_SPEC.subscribedTopics).toContain(VORA_TOPICS.COMPATIBILITY);
      expect(VORA_AGENT_SPEC.subscribedTopics).toContain(VORA_TOPICS.FEEDBACK);
    });

    it('should publish to 2 topics', () => {
      expect(VORA_AGENT_SPEC.publishedTopics).toHaveLength(2);
      expect(VORA_AGENT_SPEC.publishedTopics).toContain(VORA_TOPICS.SELECTION);
      expect(VORA_AGENT_SPEC.publishedTopics).toContain(VORA_TOPICS.SYNTHESIS);
    });

    it('should have 5 capabilities', () => {
      expect(VORA_AGENT_SPEC.capabilities).toHaveLength(5);
      expect(VORA_AGENT_SPEC.capabilities).toContain('voice-recommendation');
      expect(VORA_AGENT_SPEC.capabilities).toContain('compatibility-analysis');
    });

    it('should have health check configuration', () => {
      expect(VORA_AGENT_SPEC.healthCheck.heartbeatIntervalMs).toBe(30_000);
      expect(VORA_AGENT_SPEC.healthCheck.timeoutMs).toBe(5_000);
    });

    it('should depend on AgentEventBus', () => {
      expect(VORA_AGENT_SPEC.dependencies).toContain('AgentEventBus');
    });
  });

  // =========================================================================
  // UNIFIED_VORA_SERVICE_SPEC (S2-T2)
  // =========================================================================
  describe('UNIFIED_VORA_SERVICE_SPEC', () => {
    it('should have correct service name', () => {
      expect(UNIFIED_VORA_SERVICE_SPEC.name).toBe('UnifiedVoraService');
    });

    it('should have 5 methods', () => {
      expect(UNIFIED_VORA_SERVICE_SPEC.methods).toHaveLength(5);
    });

    it('should have all required method names', () => {
      const methodNames = UNIFIED_VORA_SERVICE_SPEC.methods.map(m => m.name);
      expect(methodNames).toContain('recommend');
      expect(methodNames).toContain('select');
      expect(methodNames).toContain('checkCompatibility');
      expect(methodNames).toContain('triggerSynthesis');
      expect(methodNames).toContain('submitFeedback');
    });

    it('should have EventBus topic for each method', () => {
      UNIFIED_VORA_SERVICE_SPEC.methods.forEach(method => {
        expect(method.eventBusTopic).toBeTruthy();
        expect(method.eventBusTopic).toMatch(/^vora:/);
      });
    });

    it('should subscribe to 3 topics and publish to 2', () => {
      expect(UNIFIED_VORA_SERVICE_SPEC.eventBusIntegration.subscribes).toHaveLength(3);
      expect(UNIFIED_VORA_SERVICE_SPEC.eventBusIntegration.publishes).toHaveLength(2);
    });

    it('should have LRU caching with 5-minute TTL', () => {
      expect(UNIFIED_VORA_SERVICE_SPEC.caching.strategy).toContain('LRU');
      expect(UNIFIED_VORA_SERVICE_SPEC.caching.ttlMs).toBe(300_000);
    });
  });

  // =========================================================================
  // getVoraIntegrationStatus()
  // =========================================================================
  describe('getVoraIntegrationStatus', () => {
    it('should return 3 tasks', () => {
      const status = getVoraIntegrationStatus();
      expect(status).toHaveLength(3);
    });

    it('should have correct task IDs', () => {
      const status = getVoraIntegrationStatus();
      const taskIds = status.map(t => t.taskId);
      expect(taskIds).toContain('S2-T1');
      expect(taskIds).toContain('S2-T2');
      expect(taskIds).toContain('S2-T3');
    });

    it('should have S2-T3 as completed', () => {
      const status = getVoraIntegrationStatus();
      const t3 = status.find(t => t.taskId === 'S2-T3');
      expect(t3?.status).toBe('completed');
    });

    it('should have valid status values for all tasks', () => {
      const status = getVoraIntegrationStatus();
      const validStatuses = ['not_started', 'in_progress', 'completed', 'blocked'];
      status.forEach(task => {
        expect(validStatuses).toContain(task.status);
      });
    });

    it('should have dependencies and deliverables for each task', () => {
      const status = getVoraIntegrationStatus();
      status.forEach(task => {
        expect(task.dependencies.length).toBeGreaterThan(0);
        expect(task.deliverables.length).toBeGreaterThan(0);
      });
    });
  });

  // =========================================================================
  // generateVoraArchitectureDoc()
  // =========================================================================
  describe('generateVoraArchitectureDoc', () => {
    it('should return a non-empty string', () => {
      const doc = generateVoraArchitectureDoc();
      expect(doc.length).toBeGreaterThan(1000);
    });

    it('should contain Mermaid diagrams', () => {
      const doc = generateVoraArchitectureDoc();
      expect(doc).toContain('```mermaid');
      // Should have at least 3 Mermaid diagrams
      const mermaidCount = (doc.match(/```mermaid/g) || []).length;
      expect(mermaidCount).toBeGreaterThanOrEqual(3);
    });

    it('should contain all 5 VORA topics', () => {
      const doc = generateVoraArchitectureDoc();
      Object.values(VORA_TOPICS).forEach(topic => {
        expect(doc).toContain(topic);
      });
    });

    it('should contain all section headers', () => {
      const doc = generateVoraArchitectureDoc();
      expect(doc).toContain('Executive Summary');
      expect(doc).toContain('VORA Voice Dimensions');
      expect(doc).toContain('EventBus Topics');
      expect(doc).toContain('VoraAgentRealtime');
      expect(doc).toContain('UnifiedVoraService');
      expect(doc).toContain('Anti-Drift Safeguards');
    });

    it('should contain gap resolution table', () => {
      const doc = generateVoraArchitectureDoc();
      expect(doc).toContain('DRIFT-4');
      expect(doc).toContain('G1');
      expect(doc).toContain('G3');
      expect(doc).toContain('G9');
    });

    it('should contain migration path diagram', () => {
      const doc = generateVoraArchitectureDoc();
      expect(doc).toContain('Pre-S2');
      expect(doc).toContain('Post-S2');
      expect(doc).toContain('consolidate');
    });
  });

  // =========================================================================
  // Type Safety Tests
  // =========================================================================
  describe('Type Safety', () => {
    it('should accept valid VoraRecommendationPayload', () => {
      const payload: VoraRecommendationPayload = {
        sessionId: 'test-session-1',
        creationContext: { theme: 'love', emotion: 'joy', genre: 'pop' },
        limit: 3,
        includeCompatibility: true,
      };
      expect(payload.sessionId).toBeTruthy();
      expect(payload.limit).toBe(3);
    });

    it('should accept valid VoraSelectionPayload', () => {
      const payload: VoraSelectionPayload = {
        sessionId: 'test-session-1',
        voraId: 'vora-001',
        voraName: 'Luna',
        selectedBy: 'ai_recommendation',
        confidence: 0.92,
      };
      expect(payload.selectedBy).toBe('ai_recommendation');
    });

    it('should accept valid VoraFeedbackPayload', () => {
      const payload: VoraFeedbackPayload = {
        sessionId: 'test-session-1',
        voraId: 'vora-001',
        rating: 5,
        feedback: 'Excellent voice quality',
        dimensions: { temperature: 4, presence: 5 },
      };
      expect(payload.rating).toBe(5);
      expect(payload.dimensions.temperature).toBe(4);
    });

    it('should accept valid VoraSynthesisPayload', () => {
      const payload: VoraSynthesisPayload = {
        sessionId: 'test-session-1',
        voraId: 'vora-001',
        parameters: {
          temperature: 'warm',
          presence: 'expansive',
          texture: 'smooth',
          spectralRange: 'alto',
        },
        lyrics: 'Hello world',
        duration: 180,
      };
      expect(payload.parameters.temperature).toBe('warm');
    });

    it('should accept valid VoraCompatibilityPayload', () => {
      const payload: VoraCompatibilityPayload = {
        sessionId: 'test-session-1',
        voraIds: ['vora-001', 'vora-002'],
        harmonyType: 'complementary',
      };
      expect(payload.voraIds).toHaveLength(2);
    });
  });
});
