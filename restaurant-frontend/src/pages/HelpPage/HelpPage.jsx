import {useEffect, useState} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './HelpPage.css';

const helpDocuments = {
    'user-manual': {
        path: '/help/user-manual.md',
    },
    about: {
        path: '/help/about.md',
    },
};

function HelpPage({documentId}) {
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const document = helpDocuments[documentId];

    useEffect(() => {
        if (!document) {
            return;
        }

        let cancelled = false;

        const loadDocument = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await fetch(document.path);

                if (!response.ok) {
                    throw new Error('Failed to load help document');
                }

                const text = await response.text();

                if (!cancelled) {
                    setContent(text);
                }
            } catch (err) {
                if (!cancelled) {
                    setContent('');
                    setError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadDocument();

        return () => {
            cancelled = true;
        };
    }, [document]);

    if (!document) {
        return (
            <div className="app-placeholder">
                Help document not found
            </div>
        );
    }

    return (
        <div className="help-page">
            {loading && (
                <div className="app-placeholder">
                    Загрузка документа...
                </div>
            )}

            {error && (
                <div className="help-page-error">
                    {error}
                </div>
            )}

            {!loading && !error && (
                <div className="help-page-content">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                {content}
                    </ReactMarkdown>
                </div>
            )}
        </div>
    );
}

export default HelpPage;
