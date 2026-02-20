// src/MarkdownRenderer.tsx
import React, { useState, useMemo, memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';

interface MarkdownRendererProps {
    content: string;
    searchQuery?: string;
}

// Cache dark mode check
let cachedIsDark: boolean | null = null;
if (typeof window !== 'undefined') {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    cachedIsDark = mediaQuery.matches;
    mediaQuery.addEventListener('change', (e) => {
        cachedIsDark = e.matches;
    });
}

const isDarkMode = () => cachedIsDark ?? false;

// Helper to highlight text
const HighlightedText = ({ text, query }: { text: string; query: string }) => {
    if (!query || !text) return <>{text}</>;

    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));

    return (
        <>
            {parts.map((part, i) =>
                part.toLowerCase() === query.toLowerCase() ? (
                    <mark key={i} className="search-highlight">
                        {part}
                    </mark>
                ) : (
                    part
                )
            )}
        </>
    );
};

// Helper to recursively process children for highlighting
function processChildren(children: React.ReactNode, query?: string): React.ReactNode {
    if (!query) return children;

    return React.Children.map(children, (child) => {
        if (typeof child === 'string') {
            return <HighlightedText text={child} query={query} />;
        }

        if (React.isValidElement(child)) {
            // Cast props to allow access to children
            const props = child.props as { children?: React.ReactNode };

            if (props.children) {
                return React.cloneElement(child, {
                    children: processChildren(props.children, query)
                } as any);
            }
        }
        return child;
    });
}

export const MarkdownRenderer = memo(function MarkdownRenderer({ content, searchQuery }: MarkdownRendererProps) {
    const components = useMemo(() => ({
        code({ className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const codeString = String(children).replace(/\n$/, '');

            if (match) {
                return <CodeBlock language={match[1]} code={codeString} />;
            }

            return (
                <code className="inline-code" {...props}>
                    <HighlightedText text={String(children)} query={searchQuery || ''} />
                </code>
            );
        },
        pre({ children }: any) {
            return <>{children}</>;
        },
        p({ children }: any) {
            return <p className="md-paragraph">{processChildren(children, searchQuery)}</p>;
        },
        ul({ children }: any) {
            return <ul className="md-list">{processChildren(children, searchQuery)}</ul>;
        },
        ol({ children }: any) {
            return <ol className="md-list md-list-ordered">{processChildren(children, searchQuery)}</ol>;
        },
        li({ children }: any) {
            return <li className="md-list-item">{processChildren(children, searchQuery)}</li>;
        },
        h1({ children }: any) {
            return <h1 className="md-heading md-h1">{processChildren(children, searchQuery)}</h1>;
        },
        h2({ children }: any) {
            return <h2 className="md-heading md-h2">{processChildren(children, searchQuery)}</h2>;
        },
        h3({ children }: any) {
            return <h3 className="md-heading md-h3">{processChildren(children, searchQuery)}</h3>;
        },
        blockquote({ children }: any) {
            return <blockquote className="md-blockquote">{processChildren(children, searchQuery)}</blockquote>;
        },
        a({ href, children }: any) {
            return (
                <a href={href} className="md-link" target="_blank" rel="noopener noreferrer">
                    {processChildren(children, searchQuery)}
                </a>
            );
        },
        table({ children }: any) {
            return (
                <div className="md-table-wrapper">
                    <table className="md-table">{processChildren(children, searchQuery)}</table>
                </div>
            );
        },
        th({ children }: any) {
            return <th className="md-th">{processChildren(children, searchQuery)}</th>;
        },
        td({ children }: any) {
            return <td className="md-td">{processChildren(children, searchQuery)}</td>;
        },
    }), [searchQuery]);

    return (
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
            {content}
        </ReactMarkdown>
    );
});

// Memoized CodeBlock
const CodeBlock = memo(function CodeBlock({ language, code }: { language: string; code: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const style = isDarkMode() ? oneDark : oneLight;

    return (
        <div className="code-block-wrapper">
            <div className="code-block-header">
                <span className="code-block-language">{language}</span>
                <button
                    className="code-block-copy"
                    onClick={handleCopy}
                    title={copied ? "Copied!" : "Copy code"}
                >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? "Copied!" : "Copy"}</span>
                </button>
            </div>
            <SyntaxHighlighter
                style={style}
                language={language}
                PreTag="div"
                className="code-block-content"
                showLineNumbers={code.split('\n').length > 3}
                customStyle={{
                    margin: 0,
                    borderRadius: '0 0 8px 8px',
                    fontSize: '13px',
                }}
            >
                {code}
            </SyntaxHighlighter>
        </div>
    );
});

export default MarkdownRenderer;