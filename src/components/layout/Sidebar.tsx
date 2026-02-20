import { Key, BrainCircuit } from "lucide-react";
import { LocalConversation } from "../../db";
import { NewChatButton } from "../sidebar/NewChatButton";
import {ConversationList} from "../sidebar/ConversationList.tsx";

interface SidebarProps {
    conversations: LocalConversation[];
    activeConvId: string | null;
    editingConvId: string | null;
    editTitle: string;
    hasApiKey: boolean;
    onCreateChat: () => void;
    onSelectConv: (id: string) => void;
    onDeleteConv: (e: React.MouseEvent, id: string) => void;
    onStartEdit: (conv: LocalConversation, e?: React.MouseEvent) => void;
    onSaveEdit: (id: string) => void;
    onCancelEdit: () => void;
    onEditChange: (value: string) => void;
    onOpenSettings: () => void;
    onOpenModelManager?: () => void;
}

export function Sidebar({
                            conversations,
                            activeConvId,
                            editingConvId,
                            editTitle,
                            hasApiKey,
                            onCreateChat,
                            onSelectConv,
                            onDeleteConv,
                            onStartEdit,
                            onSaveEdit,
                            onCancelEdit,
                            onEditChange,
                            onOpenSettings,
                            onOpenModelManager,
                        }: SidebarProps) {
    return (
        <aside className="sidebar">
            <NewChatButton onClick={onCreateChat} />
            <ConversationList
                conversations={conversations}
                activeConvId={activeConvId}
                editingConvId={editingConvId}
                editTitle={editTitle}
                onSelect={onSelectConv}
                onDelete={onDeleteConv}
                onStartEdit={onStartEdit}
                onSaveEdit={onSaveEdit}
                onCancelEdit={onCancelEdit}
                onEditChange={onEditChange}
            />
            <div className="sidebar-footer">
                {onOpenModelManager && (
                    <button 
                        onClick={onOpenModelManager} 
                        className="settings-btn model-manager-btn" 
                        title="Manage Custom Models"
                    >
                        <BrainCircuit size={18} />
                        Models
                    </button>
                )}
                <button onClick={onOpenSettings} className="settings-btn" title="Settings">
                    <Key size={18} />
                    {hasApiKey ? "API Key Set" : "Set API Key"}
                </button>
            </div>
        </aside>
    );
}