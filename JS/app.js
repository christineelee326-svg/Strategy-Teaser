document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // 1. CONFIGURATION & STATE
    // ==========================================
    const STORAGE_KEY = 'strategyRealizationDiagnosticState';

    // --> PASTE YOUR NEW GOOGLE APPS SCRIPT URL HERE <--
    const GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyjpApFxvG_NhInKhTA4ANM-zoOJoZUu55BhCCLIVcCswdOTuA-JsfFNufMNcghrWbH/exec';

    let appState = 'intro';
    let userAnswers = [];
    let userInfo = {};

    // ==========================================
    // 2. DATA: QUESTIONS & MAPPING
    // ==========================================
    // Dimension codes match the source diagnostic: SS, TR, IN, PO, OU, AG
    const masterQuestions = [
        { dimension: "SS", statement: "Our strategy clearly defines where we will compete and how we will win.",
          scaleLabels: ["No clear strategy", "Broad aspirations only", "Defined but not specific", "Clear where and how we win", "Clear and differentiated"] },
        { dimension: "SS", statement: "Leadership makes explicit tradeoffs about where not to invest and what we will not pursue.",
          scaleLabels: ["We rarely say no", "Discussed, rarely acted on", "Some tradeoffs, inconsistent", "Tradeoffs made regularly", "Clear on what we won't do"] },

        { dimension: "TR", statement: "I clearly understand the organization's top strategic priorities and how they will drive growth.",
          scaleLabels: ["Can't name our priorities", "Know some, not the why", "Understood, growth link unclear", "Clear on priorities and why", "Crystal clear to everyone"] },
        { dimension: "TR", statement: "Our strategy guides the decisions made across the organization (hiring, product, partnerships, etc.).",
          scaleLabels: ["Rarely guides decisions", "Only at the top", "Guides some areas", "Guides most decisions", "Default lens everywhere"] },

        { dimension: "IN", statement: "Funding decisions clearly align to strategic priorities.",
          scaleLabels: ["Driven by politics or history", "Legacy budgets dominate", "Part priorities, part inertia", "Clearly follows priorities", "Actively reallocated to priorities"] },
        { dimension: "IN", statement: "Leaders consistently reinforce strategic priorities by declining opportunities that do not align.",
          scaleLabels: ["We rarely decline anything", "Rarely decline off-strategy", "Decline sometimes", "Routinely decline off-strategy", "Saying no is a discipline"] },

        { dimension: "PO", statement: "The number of strategic initiatives underway is realistic given our capacity to deliver.",
          scaleLabels: ["Far too many initiatives", "Overloaded, initiatives stall", "Stretched but manageable", "Matched to capacity", "Deliberately sized to capacity"] },
        { dimension: "PO", statement: "Accountability for outcomes is clearly defined.",
          scaleLabels: ["No clear owners", "Ownership is ambiguous", "Owners exist, inconsistent", "Clear owner per initiative", "Ownership explicit and upheld"] },

        { dimension: "OU", statement: "Success metrics are defined before initiatives begin.",
          scaleLabels: ["No success metrics", "Metrics set too late", "Sometimes set upfront", "Usually set before start", "Always defined upfront"] },
        { dimension: "OU", statement: "Leaders have confidence in the organization's ability to deliver results.",
          scaleLabels: ["Delivery unpredictable", "Depends on a few people", "Hit or miss", "Generally confident", "Consistently delivers"] },

        { dimension: "AG", statement: "There is a clear cadence for reviewing outcomes and adjusting strategy and resources accordingly.",
          scaleLabels: ["No regular reviews", "Only when problems arise", "Review but rarely act", "Regular reviews adjust course", "Continuous review and reallocation"] },
        { dimension: "AG", statement: "Strategy evolves regularly in response to what we learn, market trends and competitive shifts.",
          scaleLabels: ["Strategy rarely changes", "Changes only in crisis", "Adjusts slowly", "Evolves as we learn", "Continuously adapts"] }
    ];

    const TOTAL_QUESTIONS = masterQuestions.length;

    const allDimKeys = ['SS', 'TR', 'IN', 'PO', 'OU', 'AG'];

    // ==========================================
    // 3. REPORT CONTENT
    // ==========================================
    const reportContent = {
        dimensions: {
            SS: {
                title: "Strategic Strength", desc: "Clarity of where you compete and how you win.",
                benchmark: "Ask executives whether their company's offerings are differentiated and about 80% will say yes. Ask their customers the same question and only about 10% agree.",
                benchmarkSource: "Bain & Company — Living Differentiation"
            },
            TR: {
                title: "Translation", desc: "How well strategy cascades into everyday priorities and decisions.",
                benchmark: "Only 28% of executives and managers responsible for executing strategy can list three of their company's strategic priorities.",
                benchmarkSource: "MIT Sloan Management Review — No One Knows Your Strategy (Sull et al., 124 organizations)"
            },
            IN: {
                title: "Investments", desc: "Alignment of funding and resource decisions to strategic priorities.",
                benchmark: "A third of companies reallocate just 1% of capital across business units year to year; the average across all companies is only 8%.",
                benchmarkSource: "McKinsey — How Nimble Resource Allocation Can Double Your Company's Value"
            },
            PO: {
                title: "Portfolio/Initiatives", desc: "Capacity and accountability for delivering strategic initiatives.",
                benchmark: "84% of organizations struggle to align their portfolios to strategy.",
                benchmarkSource: "Gartner — Strategic Portfolio Management Research"
            },
            OU: {
                title: "Outcomes", desc: "Discipline in defining, tracking, and learning from strategic results.",
                benchmark: "88% of executives struggle to capture value from their technology investments — meaning they can't measure or realize the outcomes they expected.",
                benchmarkSource: "PwC Pulse Survey, August 2023"
            },
            AG: {
                title: "Agility", desc: "Speed and consistency of adapting strategy as conditions change.",
                benchmark: "Only 22% of organizations qualify as truly agile — achieving a balance of dynamism and stability.",
                benchmarkSource: "McKinsey — The Five Trademarks of Agile Organizations"
            }
        },

        // Ideal dimension profile per archetype, in [SS, TR, IN, PO, OU, AG] order.
        // Used to compute Euclidean distance from a respondent's scores.
        archetypeProfiles: {
            "Vision-Led Organization":              [4.5, 2.5, 2.5, 2.5, 2.5, 3.0],
            "Operationally Efficient Performer":    [3.0, 3.5, 4.5, 4.5, 4.0, 2.5],
            "Fragmented Innovator":                 [3.0, 2.0, 2.0, 2.0, 2.5, 3.5],
            "Aligned Scaler":                       [4.0, 4.5, 4.0, 4.0, 4.0, 3.0],
            "Adaptive Learning Organization":       [4.0, 4.0, 4.0, 4.0, 4.5, 4.5]
        },

        archetypes: {
            "Vision-Led Organization": {
                name: "Vision-Led Organization",
                icon: "compass",
                description: "You have a clear, compelling strategy and know where you want to win — but that direction isn't yet fully converted into aligned action. Priorities are understood at the top more than they are felt in day-to-day funding and execution."
            },
            "Operationally Efficient Performer": {
                name: "Operationally Efficient Performer",
                icon: "settings",
                description: "You execute reliably and get things done — a strong delivery engine. The opportunity sits at the top and the edges: sharpening strategic choice and building the cadence to adapt before today's plan goes stale."
            },
            "Fragmented Innovator": {
                name: "Fragmented Innovator",
                icon: "shuffle",
                description: "There is plenty of energy, ideas, and initiative — but without a focusing strategy and the discipline to say no, effort spreads thin and is hard to trace to results. Coherence, not activity, is the constraint."
            },
            "Aligned Scaler": {
                name: "Aligned Scaler",
                icon: "trending-up",
                description: "Strategy is clear and it cascades — priorities, funding, and delivery are aligned and producing results. You are built to scale. The next frontier is adaptivity: learning and re-shaping as fast as the market moves."
            },
            "Adaptive Learning Organization": {
                name: "Adaptive Learning Organization",
                icon: "sparkles",
                description: "Rare air: clear direction, aligned execution, measurable outcomes, and the agility to learn and re-shape continuously. The focus now is protecting that edge as you grow."
            }
        },

        // Score-level recommendations, keyed by dimension code then Score Level (1-5).
        // Level is the respondent's dimension score rounded to the nearest whole number (see getLevel).
        recommendations: {
            SS: {
                1: {
                    likelySituation: "Your strategy may not clearly define where you will win or how you will differentiate. Teams may struggle to understand what truly matters.",
                    actions: [
                        "Convene the executive leadership team to define 3–5 measurable enterprise outcomes that anchor the strategy",
                        "Facilitate a leadership working session to define explicit tradeoffs on what the organization will not pursue"
                    ]
                },
                2: {
                    likelySituation: "Your strategy exists but priorities may compete and your differentiation may not be consistently understood across the organization.",
                    actions: [
                        "Use the enterprise strategy or planning process to refine strategic priorities so each has measurable outcomes",
                        "Leverage the strategy team to run a leadership workshop clarifying your value proposition versus competitors"
                    ]
                },
                3: {
                    likelySituation: "Your strategy is generally clear, but operational decisions do not always reinforce it consistently.",
                    actions: [
                        "Require hiring, investment, and partnership proposals to explicitly reference strategic priorities",
                        "Add a strategy review segment to leadership planning and quarterly business review meetings"
                    ]
                },
                4: {
                    likelySituation: "Your strategy is clear and differentiated. The opportunity is to ensure it continues to evolve as markets and conditions change.",
                    actions: [
                        "Conduct an annual strategy refresh session to reassess market assumptions and competitive positioning",
                        "Reinforce strategy through consistent leadership messaging and internal communications"
                    ]
                },
                5: {
                    likelySituation: "Your strategy is sharp, differentiated, and widely understood — a genuine source of competitive advantage.",
                    actions: [
                        "Codify the strategy narrative and use it to onboard leaders and pressure-test every major decision",
                        "Continuously scan for disruptors and refresh where-to-play / how-to-win before the market forces it"
                    ]
                }
            },
            TR: {
                1: {
                    likelySituation: "Teams may not clearly understand how the strategy connects to their daily work or priorities.",
                    actions: [
                        "Work with business leaders to cascade strategy into team-level goals tied to enterprise outcomes",
                        "Facilitate leadership alignment sessions where leaders interpret strategy for their teams"
                    ]
                },
                2: {
                    likelySituation: "Some teams translate strategy into action effectively, but this happens unevenly across the organization.",
                    actions: [
                        "Introduce a standard goal-setting framework (e.g., OKRs) that links team objectives to strategic priorities",
                        "Develop simple strategy maps or visual frameworks that show how work supports enterprise outcomes"
                    ]
                },
                3: {
                    likelySituation: "Strategy is generally understood, but it is not always used to guide everyday decisions.",
                    actions: [
                        "Require leaders to communicate how team priorities connect to strategy during planning and review cycles",
                        "Publicize case examples of teams delivering strategic outcomes in leadership forums"
                    ]
                },
                4: {
                    likelySituation: "Strategy is consistently translated into operational priorities across teams.",
                    actions: [
                        "Continue reinforcing alignment through quarterly planning and review discussions",
                        "Encourage leaders to propose new initiatives that directly advance strategic priorities"
                    ]
                },
                5: {
                    likelySituation: "Strategy is understood and acted on at every level; line-of-sight from enterprise goals to daily work is clear.",
                    actions: [
                        "Make strategic line-of-sight a standard in every team's planning and performance conversations",
                        "Empower frontline teams to make strategy-aligned decisions without escalation"
                    ]
                }
            },
            IN: {
                1: {
                    likelySituation: "Resources and funding decisions may not consistently reflect your strategic priorities.",
                    actions: [
                        "Conduct a rapid executive portfolio review of current initiatives against strategic priorities",
                        "Redirect funding toward the highest strategic priorities during the next budget cycle"
                    ]
                },
                2: {
                    likelySituation: "Some investments align with strategy, but tradeoffs and prioritization may not always be clear.",
                    actions: [
                        "Introduce a structured investment prioritization process led by finance and strategy",
                        "Publish transparent investment criteria and resource allocation decisions"
                    ]
                },
                3: {
                    likelySituation: "Investments generally support strategy, but future capabilities may not yet be fully funded.",
                    actions: [
                        "Ask strategy and finance teams to identify capability gaps needed for future strategy",
                        "Review investment plans to ensure balance between short-term performance and long-term growth"
                    ]
                },
                4: {
                    likelySituation: "Investments are aligned with strategy. The focus now is maintaining discipline as priorities evolve.",
                    actions: [
                        "Hold semiannual portfolio alignment reviews to confirm investments still support strategy",
                        "Ensure investment plans include capabilities required for future strategic growth"
                    ]
                },
                5: {
                    likelySituation: "Capital and resources flow dynamically to strategic priorities and are reallocated as priorities shift.",
                    actions: [
                        "Institutionalize continuous reallocation and zero-based reviews to keep funding on-strategy",
                        "Reserve deliberate capacity to fund emerging bets and future capabilities"
                    ]
                }
            },
            PO: {
                1: {
                    likelySituation: "Strategic initiatives may lack clear ownership, coordination, or structure to deliver results.",
                    actions: [
                        "Assign named executive sponsors and initiative owners with defined success metrics",
                        "Reduce initiative volume through a leadership prioritization exercise to match execution capacity"
                    ]
                },
                2: {
                    likelySituation: "Initiatives move forward, but collaboration and delivery reliability may vary across teams.",
                    actions: [
                        "Implement initiative tracking dashboards that highlight dependencies and delivery risks",
                        "Establish cross-functional working groups for major strategic initiatives"
                    ]
                },
                3: {
                    likelySituation: "Initiatives are generally delivered successfully, though speed and coordination could improve.",
                    actions: [
                        "Streamline decision-making authority for initiative teams to accelerate delivery",
                        "Schedule coordination forums across teams working on shared strategic priorities"
                    ]
                },
                4: {
                    likelySituation: "Execution discipline is strong. The opportunity is ensuring innovation and adaptability continue.",
                    actions: [
                        "Encourage initiative teams to pilot new approaches and test improvements",
                        "Conduct an annual initiative portfolio review to identify opportunities for innovation"
                    ]
                },
                5: {
                    likelySituation: "Execution is disciplined and the portfolio is sized to capacity, with clear ownership and reliable delivery.",
                    actions: [
                        "Protect delivery capacity from creep by maintaining a disciplined stop/start cadence",
                        "Institutionalize a lightweight innovation pipeline alongside core execution"
                    ]
                }
            },
            OU: {
                1: {
                    likelySituation: "Strategic outcomes or value realization may not be consistently measured or tracked.",
                    actions: [
                        "Define success metrics for each strategic initiative before launch",
                        "Build leadership dashboards linking initiatives to strategic outcomes"
                    ]
                },
                2: {
                    likelySituation: "Outcomes are measured in some areas, but insights may not consistently inform decisions.",
                    actions: [
                        "Share outcome performance data in leadership reviews to improve transparency",
                        "Use quarterly outcome reviews to redirect or stop underperforming initiatives"
                    ]
                },
                3: {
                    likelySituation: "Performance outcomes are tracked, but opportunities exist to extract deeper learning.",
                    actions: [
                        "Use performance insights to refine initiatives and inform investment decisions",
                        "Require leaders to reference outcome data when making strategic decisions"
                    ]
                },
                4: {
                    likelySituation: "Your organization measures results well. The next opportunity is using those insights to drive new value.",
                    actions: [
                        "Identify new opportunities based on performance insights",
                        "Continue refining metrics that measure long-term value creation"
                    ]
                },
                5: {
                    likelySituation: "Outcomes are measured rigorously and insights consistently drive bolder, well-founded decisions.",
                    actions: [
                        "Use the track record to inform more ambitious, evidence-based strategic bets",
                        "Tie long-term value-creation metrics into executive and board reporting"
                    ]
                }
            },
            AG: {
                1: {
                    likelySituation: "Your organization may struggle to adapt strategy in response to new learning or market changes, which can create gaps versus competitors or customer expectations.",
                    actions: [
                        "Introduce quarterly strategy and performance reviews to adjust strategy based on results",
                        "Encourage teams to test strategic assumptions through small pilot experiments"
                    ]
                },
                2: {
                    likelySituation: "Adaptation occurs occasionally but learning is not yet systematic across the organization.",
                    actions: [
                        "Establish a process for capturing and sharing lessons learned across teams",
                        "Ask leadership teams to review emerging market signals during strategy reviews"
                    ]
                },
                3: {
                    likelySituation: "Your organization adapts periodically and remains competitive, though the speed of learning could increase.",
                    actions: [
                        "Launch structured experimentation programs tied to strategic priorities",
                        "Review strategic assumptions during annual and mid-year planning cycles"
                    ]
                },
                4: {
                    likelySituation: "Your organization adapts proactively and effectively. The focus now is sustaining learning discipline.",
                    actions: [
                        "Encourage leaders to expand experimentation aligned with strategic priorities",
                        "Schedule periodic reviews of strategy against market and competitive trends"
                    ]
                },
                5: {
                    likelySituation: "Your organization senses and adapts continuously; learning is a systematic, cultural advantage.",
                    actions: [
                        "Guard against complacency and complexity as you scale; keep feedback loops fast",
                        "Share adaptive practices across the enterprise to institutionalize the capability"
                    ]
                }
            }
        }
    };

    const DOMElements = {
        mainHeader: document.getElementById('main-header'),
        introSection: document.getElementById('intro-section'),
        diagnosticSection: document.getElementById('diagnostic-section'),
        reportSection: document.getElementById('report-section'),

        startButton: document.getElementById('start-button'),
        startButtonText: document.getElementById('start-button-text'),
        resumeButton: document.getElementById('resume-button'),
        submitPartButton: document.getElementById('submit-part-button'),
        printButton: document.getElementById('print-report-button'),
        restartButton: document.getElementById('restart-diagnostic-button'),
        restartInProgressButton: document.getElementById('restart-in-progress-button'),

        questionsContainer: document.getElementById('questions-container'),
        dimensionScoresContainer: document.getElementById('dimension-scores-container'),
        focusAreasContainer: document.getElementById('focus-areas-container'),

        progressBar: document.getElementById('progress-bar-inner'),
        progressText: document.getElementById('overall-progress-text'),
        validationMessage: document.getElementById('validation-message-area'),
        introValidationMessage: document.getElementById('intro-validation-message'),

        userInfoDisplay: document.getElementById('report-user-info'),
        archetypeName: document.getElementById('archetype-name'),
        archetypeDescription: document.getElementById('archetype-description'),
        archetypeCard: document.getElementById('archetype-card'),

        focusDimsText: document.getElementById('focus-dims-text')
    };

    // ==========================================
    // 5. CORE LOGIC & ALGORITHMS
    // ==========================================

    // Rounds a dimension's average score to the nearest whole Score Level (1-5)
    // to match the source diagnostic's five recommendation levels.
    const getLevel = (score) => Math.min(5, Math.max(1, Math.round(score)));

    const calculateScores = () => {
        const dimScores = {};
        const dimCounts = {};

        allDimKeys.forEach(dim => { dimScores[dim] = 0; dimCounts[dim] = 0; });

        masterQuestions.forEach((q, i) => {
            const answerObj = userAnswers.find(ans => ans.questionIndex === i);
            const val = answerObj ? answerObj.likertResponse : 1;
            dimScores[q.dimension] += val;
            dimCounts[q.dimension] += 1;
        });

        const finalDimScores = {};
        allDimKeys.forEach(dim => {
            finalDimScores[dim] = parseFloat((dimScores[dim] / dimCounts[dim]).toFixed(2));
        });

        return finalDimScores;
    };

    // Nearest-archetype match via Euclidean distance across the six dimension scores.
    const determineArchetype = (dimScores) => {
        const respondentVector = allDimKeys.map(dim => dimScores[dim]);

        let bestArchetype = null;
        let bestDistance = Infinity;

        Object.entries(reportContent.archetypeProfiles).forEach(([archetype, profile]) => {
            const distance = Math.sqrt(
                profile.reduce((sum, idealVal, i) => sum + Math.pow(respondentVector[i] - idealVal, 2), 0)
            );
            if (distance < bestDistance) {
                bestDistance = distance;
                bestArchetype = archetype;
            }
        });

        return bestArchetype;
    };

    // Identifies the two lowest-scoring dimensions (ties broken by dimension order).
    const identifyFocusAreas = (dimScores) => {
        const ranked = allDimKeys.map(dim => ({
            key: dim,
            title: reportContent.dimensions[dim].title,
            score: dimScores[dim],
            level: getLevel(dimScores[dim])
        })).sort((a, b) => a.score - b.score);

        return ranked.slice(0, 2);
    };

    // Red/Amber/Green coding split into equal thirds of the 1-5 scale:
    // red 1 - 2.33, amber 2.33 - 3.67, green 3.67 - 5.
    const getRAGColor = (score) => {
        if (score >= 1 + (8 / 3)) return 'green';
        if (score >= 1 + (4 / 3)) return 'amber';
        return 'red';
    };

    const getColorClass = (score) => {
        const color = getRAGColor(score);
        if (color === 'green') return 'text-green-600 bg-green-50 border-green-200';
        if (color === 'amber') return 'text-amber-600 bg-amber-50 border-amber-200';
        return 'text-red-600 bg-red-50 border-red-200';
    };

    // ==========================================
    // 6. UI RENDER, VALIDATION & SUBMISSION
    // ==========================================

    const getDemographicFields = () => ({
        fullName:    document.getElementById('full-name'),
        workEmail:   document.getElementById('work-email'),
        jobRole:     document.getElementById('job-role'),
        companyName: document.getElementById('company-name')
    });

    const validateDemographics = () => {
        const fields = getDemographicFields();

        let isValid = true;

        Object.values(fields).forEach(el => {
            if (el) el.classList.remove('unanswered-form', 'border-red-500');
        });

        Object.entries(fields).forEach(([key, el]) => {
            if (el && (!el.value || !el.value.trim())) {
                el.classList.add('unanswered-form', 'border-red-500');
                isValid = false;
            } else if (el) {
                userInfo[key] = el.value.trim();
            }
        });

        if (!isValid) {
            DOMElements.introValidationMessage.classList.remove('hidden');
            return false;
        }

        DOMElements.introValidationMessage.classList.add('hidden');
        saveState();
        return true;
    };

    const autoSaveDemographics = () => {
        Object.entries(getDemographicFields()).forEach(([key, el]) => {
            if (el) userInfo[key] = el.value.trim();
        });
        saveState();
    };

    const startDiagnostic = (isResuming = false) => {
        if (!validateDemographics()) return;

        if (!isResuming) {
            userAnswers = [];
        }

        appState = 'diagnostic';
        saveState();
        if(DOMElements.mainHeader) DOMElements.mainHeader.classList.add('hidden');

        transitionSection(DOMElements.introSection, DOMElements.diagnosticSection, () => {
            renderQuestions();
            updateProgress();
            setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
        });
    };

    const renderQuestions = () => {
        DOMElements.questionsContainer.innerHTML = '';
        const indexedQuestions = masterQuestions.map((q, i) => ({ ...q, index: i }));

        // Determine how many dims should be visible based on already-saved answers
        let lastRevealedIdx = 0;
        allDimKeys.forEach((dimKey, idx) => {
            const dimIndices = indexedQuestions.filter(q => q.dimension === dimKey).map(q => q.index);
            const complete = dimIndices.every(i => userAnswers.some(a => a.questionIndex === i));
            if (complete && idx + 1 < allDimKeys.length) lastRevealedIdx = Math.max(lastRevealedIdx, idx + 1);
        });

        allDimKeys.forEach((dimKey, dimIdx) => {
            const dim = reportContent.dimensions[dimKey];
            const dimQuestions = indexedQuestions.filter(q => q.dimension === dimKey);

            const dimBox = document.createElement('div');
            dimBox.className = 'mb-8 rounded-lg border border-gray-200 overflow-hidden dim-box';
            dimBox.dataset.dim = dimKey;
            dimBox.classList.add(dimIdx <= lastRevealedIdx ? 'dim-box-revealed' : 'dim-box-hidden');

            // Header
            const header = document.createElement('div');
            header.className = 'px-6 py-4 border-b border-gray-200';
            header.style.backgroundColor = '#eef2f6';
            header.innerHTML = `<h3 class="text-base font-normal" style="color: var(--brand-primary); text-transform: uppercase;">${dim.title}</h3>`;
            dimBox.appendChild(header);

            // Benchmark stat
            const benchmark = document.createElement('div');
            benchmark.className = 'flex items-start justify-center gap-2 px-6 py-3 border-b border-gray-100 text-center';
            benchmark.style.backgroundColor = '#fafbfc';
            benchmark.innerHTML = `
                <div>
                    <p class="text-lg italic" style="color: var(--brand-secondary);">${dim.benchmark}</p>
                    <p class="text-xs not-italic" style="color: #9ca3af; font-size: 0.75rem; margin-top: 0;">${dim.benchmarkSource}</p>
                </div>
            `;
            dimBox.appendChild(benchmark);

            // Questions area
            const questionsArea = document.createElement('div');
            questionsArea.className = 'bg-white px-6 pt-4 pb-2';
            dimQuestions.forEach((q, qi) => {
                const block = document.createElement('div');
                block.className = 'question-block' + (qi === dimQuestions.length - 1 ? ' mb-4' : '');
                block.id = `q-block-${q.index}`;
                block.innerHTML = `
                    <p class="statement-text">${q.statement}</p>
                    <div class="likert-grid-container likert-grid-container--long">
                        ${[1,2,3,4,5].map(val => `
                            <div class="likert-option" data-value="${val}" data-qindex="${q.index}">
                                <input type="radio" name="q${q.index}" value="${val}">
                                <label>${q.scaleLabels[val - 1]}</label>
                            </div>
                        `).join('')}
                    </div>
                `;
                questionsArea.appendChild(block);
            });
            dimBox.appendChild(questionsArea);

            DOMElements.questionsContainer.appendChild(dimBox);
        });

        // Restore saved answers
        userAnswers.forEach(ans => {
            const block = document.getElementById(`q-block-${ans.questionIndex}`);
            if (block) {
                const opt = block.querySelector(`.likert-option[data-value="${ans.likertResponse}"]`);
                if (opt) { opt.classList.add('selected'); opt.querySelector('input').checked = true; }
            }
        });

        lucide.createIcons();
        updateDimProgress();
    };

    const updateDimProgress = () => {
        const indexedQuestions = masterQuestions.map((q, i) => ({ ...q, index: i }));
        const completedCount = allDimKeys.filter(dimKey => {
            const dimIndices = indexedQuestions.filter(q => q.dimension === dimKey).map(q => q.index);
            return dimIndices.every(i => userAnswers.some(a => a.questionIndex === i));
        }).length;
        const partIndicator = document.getElementById('part-indicator');
        if (partIndicator) partIndicator.textContent = `${completedCount} of ${allDimKeys.length} sections complete`;
    };

    const submitDataToBackend = async (payload) => {
        if (!GAS_WEBAPP_URL) {
            console.log("GAS Submissions are currently disabled. Local processing complete.");
            return true;
        }

        try {
            const response = await fetch(GAS_WEBAPP_URL, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify(payload),
                redirect: "follow"
            });
            return true;
        } catch (error) {
            console.error("Error saving data:", error);
            return false;
        }
    };

    const handleSubmit = async () => {
        const allIndices = masterQuestions.map((_, i) => i);
        let allAnswered = true;
        document.querySelectorAll('.question-block').forEach(b => b.classList.remove('unanswered'));
        allIndices.forEach(i => {
            if (!userAnswers.some(ans => ans.questionIndex === i)) {
                allAnswered = false;
                const block = document.getElementById(`q-block-${i}`);
                if (block) block.classList.add('unanswered');
            }
        });
        if (!allAnswered) {
            DOMElements.validationMessage.classList.remove('hidden');
            const firstUnanswered = document.querySelector('.unanswered');
            if (firstUnanswered) {
                const headerOffset = 150;
                const top = firstUnanswered.getBoundingClientRect().top + window.pageYOffset - headerOffset;
                window.scrollTo({ top, behavior: 'smooth' });
            }
            return;
        }

        DOMElements.validationMessage.classList.add('hidden');

        const originalBtnText = DOMElements.submitPartButton.innerHTML;
        DOMElements.submitPartButton.innerHTML = `<i data-lucide="loader-2" class="w-5 h-5 animate-spin"></i><span>Analyzing Results...</span>`;
        DOMElements.submitPartButton.disabled = true;
        lucide.createIcons();

        const dimScores = calculateScores();
        const archetypeKey = determineArchetype(dimScores);
        const focusAreas = identifyFocusAreas(dimScores);
        const archetypeData = reportContent.archetypes[archetypeKey];

        const payload = {
            userInfo: userInfo,
            scores: {
                dimensions: dimScores
            },
            userAnswers: userAnswers,
            overall: {
                archetype: archetypeData.name,
                focusAreas: focusAreas.map(f => f.key)
            }
        };

        await submitDataToBackend(payload);

        DOMElements.submitPartButton.innerHTML = originalBtnText;
        DOMElements.submitPartButton.disabled = false;
        lucide.createIcons();

        appState = 'report';
        generateReport(dimScores, archetypeKey, focusAreas);
        saveState();

        if(DOMElements.mainHeader) DOMElements.mainHeader.classList.remove('hidden');

        transitionSection(DOMElements.diagnosticSection, DOMElements.reportSection, () => {
             setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
        });
    };

    const generateReport = (dimScores, archetypeKey, focusAreas) => {
        // 0. Base User Info
        DOMElements.userInfoDisplay.textContent = `For ${userInfo.fullName} at ${userInfo.companyName}`;

        // 1. Render Archetype
        const archetypeData = reportContent.archetypes[archetypeKey];
        DOMElements.archetypeName.textContent = archetypeData.name;
        DOMElements.archetypeDescription.textContent = archetypeData.description;

        // 2. Render Dimension Score Blocks
        DOMElements.dimensionScoresContainer.innerHTML = '';
        allDimKeys.forEach(dimKey => {
            const score = dimScores[dimKey];
            const level = getLevel(score);
            const styleClasses = getColorClass(score);
            const dim = reportContent.dimensions[dimKey];
            DOMElements.dimensionScoresContainer.innerHTML += `
                <div class="flex flex-col items-center p-5 border rounded-lg bg-white shadow-sm print:shadow-none print:border-gray-300">
                    <span class="font-bold text-brand-primary mb-2 text-center">${dim.title}</span>
                    <div class="text-3xl font-extrabold mb-1 ${styleClasses.split(' ')[0]}">${score.toFixed(1)}</div>
                    <span class="text-xs uppercase tracking-wide font-bold px-2 py-1 rounded-full ${styleClasses}">Level ${level}</span>
                    <p class="text-xs text-gray-500 text-center mt-3 leading-relaxed">${dim.desc}</p>
                </div>
            `;
        });

        // 3. Render Priority Focus Areas & Immediate Actions
        DOMElements.focusDimsText.textContent = focusAreas.map(f => f.title).join(' and ');

        const accentColor = getRAGColor(focusAreas[0].score);

        const constraintCard = document.getElementById('constraint-card');
        const borderColorMap = { red: '#ef4444', amber: '#f59e0b', green: '#22c55e' };
        if (constraintCard) {
            constraintCard.style.borderLeftColor = borderColorMap[accentColor];
        }
        const deepDiveBtn = document.getElementById('constraint-deep-dive-btn');
        if (deepDiveBtn) {
            deepDiveBtn.style.backgroundColor = borderColorMap[accentColor];
            deepDiveBtn.style.borderColor = borderColorMap[accentColor];
            deepDiveBtn.style.color = (accentColor === 'amber') ? '#1e2456' : '#ffffff';
        }

        const ragLabel = { red: 'LOW', amber: 'MODERATE', green: 'HIGH' };
        const ragTextClass = { red: 'text-red-600', amber: 'text-amber-600', green: 'text-green-600' };

        const capabilityPillsHTML = focusAreas.map(f => {
            const color = getRAGColor(f.score);
            return `
                <div class="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-full bg-white">
                    <span class="text-sm font-semibold text-gray-700">${f.title}</span>
                    <span class="text-sm font-bold ${ragTextClass[color]}">${f.score.toFixed(1)}</span>
                    <span class="text-[0.65rem] uppercase tracking-wider font-bold ${ragTextClass[color]}">${ragLabel[color]}</span>
                </div>
            `;
        }).join('');

        const combinedActions = focusAreas.flatMap(f => reportContent.recommendations[f.key][f.level].actions);
        const actionsHTML = combinedActions.map(act => `
            <li class="flex items-start gap-2">
                <input type="checkbox" class="w-4 h-4 mt-0.5 flex-shrink-0 pointer-events-none rounded">
                <span class="text-sm text-gray-800">${act}</span>
            </li>
        `).join('');

        DOMElements.focusAreasContainer.innerHTML = `
            <div class="mb-6">
                <h5 class="text-xs uppercase font-bold text-gray-400 tracking-widest mb-3">Driving Capabilities</h5>
                <div class="flex flex-wrap gap-3">${capabilityPillsHTML}</div>
            </div>
            <div>
                <h5 class="text-xs uppercase font-bold text-gray-400 tracking-widest mb-2">Immediate Actions</h5>
                <ul class="space-y-2">${actionsHTML}</ul>
            </div>
        `;

        lucide.createIcons();
    };

    const updateProgress = () => {
        const count = userAnswers.length;
        const pct = Math.round((count / TOTAL_QUESTIONS) * 100);
        DOMElements.progressBar.style.width = `${pct}%`;
        DOMElements.progressText.textContent = `${pct}% Complete`;
    };

    const transitionSection = (from, to, cb) => {
        from.classList.add('hidden');
        to.classList.remove('hidden');
        if (cb) cb();
    };

    const saveState = () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ appState, userInfo, userAnswers }));
    };

    const loadState = () => {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!data) return;
        userInfo = data.userInfo || {};
        userAnswers = data.userAnswers || [];
        appState = data.appState || 'intro';

        if (userInfo.fullName) document.getElementById('full-name').value = userInfo.fullName;
        if (userInfo.workEmail) document.getElementById('work-email').value = userInfo.workEmail;
        if (userInfo.jobRole) document.getElementById('job-role').value = userInfo.jobRole;
        if (userInfo.companyName) document.getElementById('company-name').value = userInfo.companyName;

        if (appState === 'diagnostic' && userAnswers.length > 0) {
            DOMElements.resumeButton.classList.remove('hidden');
            DOMElements.resumeButton.querySelector('span').textContent = 'Resume Session';
        } else if (appState === 'report' && userAnswers.length === TOTAL_QUESTIONS) {
            DOMElements.resumeButton.classList.remove('hidden');
            DOMElements.resumeButton.querySelector('span').textContent = 'View Previous Report';
        }
    };

    // ==========================================
    // 7. EVENT LISTENERS
    // ==========================================

    document.querySelectorAll('#intro-section input, #intro-section select').forEach(el => {
        el.addEventListener('change', autoSaveDemographics);
        if (el.tagName === 'INPUT' && (el.type === 'text' || el.type === 'email')) {
            el.addEventListener('input', autoSaveDemographics);
        }
    });

    DOMElements.startButton.addEventListener('click', () => startDiagnostic(false));

    DOMElements.resumeButton.addEventListener('click', () => {
        if (!validateDemographics()) return;

        if (appState === 'report') {
            const dimScores = calculateScores();
            const archetypeKey = determineArchetype(dimScores);
            const focusAreas = identifyFocusAreas(dimScores);

            generateReport(dimScores, archetypeKey, focusAreas);

            if(DOMElements.mainHeader) DOMElements.mainHeader.classList.remove('hidden');
            transitionSection(DOMElements.introSection, DOMElements.reportSection, () => {
                 setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
            });
        } else {
            startDiagnostic(true);
        }
    });

    DOMElements.submitPartButton.addEventListener('click', handleSubmit);

    DOMElements.printButton.addEventListener('click', () => window.print());

    const handleRestart = () => {
        if(confirm("Are you sure you want to start over? Your previous answers will be cleared, but your contact information will be saved.")) {
            userAnswers = [];
            appState = 'intro';
            saveState();
            location.reload();
        }
    };

    DOMElements.restartButton.addEventListener('click', handleRestart);
    DOMElements.restartInProgressButton.addEventListener('click', handleRestart);

    DOMElements.questionsContainer.addEventListener('click', (e) => {
        const opt = e.target.closest('.likert-option');
        if (!opt) return;
        const qIndex = parseInt(opt.dataset.qindex);
        const val = parseInt(opt.dataset.value);
        const exist = userAnswers.findIndex(a => a.questionIndex === qIndex);
        if (exist > -1) { userAnswers[exist].likertResponse = val; }
        else { userAnswers.push({ questionIndex: qIndex, likertResponse: val }); }

        const block = document.getElementById(`q-block-${qIndex}`);
        block.querySelectorAll('.likert-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        opt.querySelector('input').checked = true;
        block.classList.remove('unanswered');

        // Check if this dimension is now fully answered → reveal the next one
        const dimKey = masterQuestions[qIndex].dimension;
        const indexedQs = masterQuestions.map((q, i) => ({ ...q, index: i }));
        const dimIndices = indexedQs.filter(q => q.dimension === dimKey).map(q => q.index);
        const dimComplete = dimIndices.every(i => userAnswers.some(a => a.questionIndex === i));
        if (dimComplete) {
            const currentDimIdx = allDimKeys.indexOf(dimKey);
            if (currentDimIdx < allDimKeys.length - 1) {
                const nextDimKey = allDimKeys[currentDimIdx + 1];
                const nextBox = document.querySelector(`.dim-box[data-dim="${nextDimKey}"]`);
                if (nextBox && nextBox.classList.contains('dim-box-hidden')) {
                    nextBox.classList.remove('dim-box-hidden');
                    nextBox.classList.add('dim-box-revealed');
                    setTimeout(() => {
                        const top = nextBox.getBoundingClientRect().top + window.pageYOffset - 120;
                        window.scrollTo({ top, behavior: 'smooth' });
                    }, 150);
                }
            }
            updateDimProgress();
        }

        updateProgress();
        saveState();
    });

    loadState();
});
