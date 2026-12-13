// Minimal TaskDetailView - just renders UI, state managed by parent
interface TaskDetailViewProps {
  onBack: () => void;
  assignment: {
    id: string;
    title: string;
    deadline: string;
    instruction: string;
    points?: number;
  };
  studentName: string;
  classComments: any[];
  privateComments: any[];
  onAddClassComment: (body: string) => void;
  onAddPrivateComment: (body: string) => void;
}

export default function TaskDetailView({
  onBack,
  assignment,
  studentName,
  classComments,
  privateComments,
  onAddClassComment,
  onAddPrivateComment,
}: TaskDetailViewProps) {
  return (
    <div>
      <h2>Detail Tugas: {assignment.title}</h2>
      <p>Guru: {studentName}</p>
      <p>Tenggat: {assignment.deadline}</p>
      <button onClick={onBack}>Kembali ke daftar tugas</button>
      <p>Class Comments: {classComments.length}</p>
      <p>Private Comments: {privateComments.length}</p>
    </div>
  );
}
