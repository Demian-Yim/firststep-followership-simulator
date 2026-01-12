
import { Question, Situation } from './types';

export const DIAGNOSTIC_QUESTIONS: Question[] = [
  { id: 1, text: "나는 팀의 목표 달성을 위해 적극적으로 업무에 몰입한다.", category: 'contribution' },
  { id: 2, text: "지시받지 않은 업무라도 팀에 필요하다면 스스로 찾아 수행한다.", category: 'contribution' },
  { id: 3, text: "동료들의 업무 부하가 심할 때 기꺼이 도움의 손길을 내민다.", category: 'contribution' },
  { id: 4, text: "팀 내의 갈등 상황에서 해결을 위해 적극적으로 중재에 나선다.", category: 'contribution' },
  { id: 5, text: "상사의 지시가 합리적이지 않을 때 예의를 갖추어 대안을 제시한다.", category: 'criticism' },
  { id: 6, text: "기존의 방식보다 더 효율적인 방법이 있다면 과감하게 의견을 낸다.", category: 'criticism' },
  { id: 7, text: "회의 시 다른 사람들의 의견에 대해 비판적으로 검토하고 피드백한다.", category: 'criticism' },
  { id: 8, text: "조직의 비윤리적이거나 불공정한 관행에 대해 침묵하지 않는다.", category: 'criticism' }
];

export const SIMULATION_SITUATIONS: Situation[] = [
  {
    id: 1,
    title: "불명확한 업무 지시",
    description: "팀장님이 바쁜 목소리로 '그 프로젝트 관련해서 대충 정리해서 오늘 중으로 보내줘'라고 지시하고 나가셨습니다. 무엇을 어떻게 정리해야 할지 모호한 상황입니다.",
    options: [
      { id: 'A', text: "묻지 않고 내 판단대로 일단 실행하여 보고한다.", impact: "공헌력↑ 비판력↓" },
      { id: 'B', text: "지시가 명확하지 않으므로 거절하거나 하지 않는다.", impact: "공헌력↓ 비판력↑" },
      { id: 'C', text: "다른 동료들에게 물어보며 눈치를 보다가 회피한다.", impact: "공헌력↓ 비판력↓" },
      { id: 'D', text: "업무의 목적과 기대값을 메신저나 전화를 통해 확인 후 실행한다.", impact: "공헌력↑ 비판력↑ (최적)" }
    ]
  },
  {
    id: 2,
    title: "비효율적인 회의 방식",
    description: "매일 아침 1시간씩 진행되는 스탠딩 회의가 실질적인 공유 없이 형식적으로만 흘러가고 있습니다. 모두가 피로를 느끼지만 아무도 말을 꺼내지 않습니다.",
    options: [
      { id: 'A', text: "조용히 경청하며 시키는 일에만 집중한다.", impact: "공헌력↑ 비판력↓" },
      { id: 'B', text: "회의 시간이 아깝다며 대놓고 불평을 표현한다.", impact: "공헌력↓ 비판력↑" },
      { id: 'C', text: "바쁜 척하며 회의에 늦게 참석하거나 빠진다.", impact: "공헌력↓ 비판력↓" },
      { id: 'D', text: "회의 안건을 사전에 공유하자는 효율적인 대안을 제시한다.", impact: "공헌력↑ 비판력↑ (최적)" }
    ]
  },
  {
    id: 3,
    title: "동료와의 역할 갈등",
    description: "옆자리 동료가 본인의 업무임에도 불구하고 자꾸만 당신에게 사소한 업무를 떠넘기기 시작했습니다. 이로 인해 당신의 본업에 차질이 생기고 있습니다.",
    options: [
      { id: 'A', text: "좋은 게 좋은 거라는 생각으로 묵묵히 다 해준다.", impact: "공헌력↑ 비판력↓" },
      { id: 'B', text: "그건 내 일이 아니라며 단호하게 거절하고 선을 긋는다.", impact: "공헌력↓ 비판력↑" },
      { id: 'C', text: "상대방과 대화를 피하며 업무 요청을 무시한다.", impact: "공헌력↓ 비판력↓" },
      { id: 'D', text: "업무 우선순위를 공유하며 R&R 조정을 정중히 요청한다.", impact: "공헌력↑ 비판력↑ (최적)" }
    ]
  }
];
